import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { MOST, tooLarge } from './bundleSize.mjs'
import { readLock } from './check.mjs'
import { NO_BACKING } from '../../src/world/credits/words.ts'
import { mapFile } from './fixtures.mjs'
import { writeTar } from './tar.mjs'
import { closeSpots, oldSpotsSince, strays, straysSince, tellsClosely, toldSince, unsaidSince } from './guard.mjs'
import { besides } from './nearby.mjs'
import { copiedIn, outlineIn } from './outlines.mjs'
import { readUnsaid, unsaidIn } from './unsaid.mjs'
import { unhooked } from '../places/hooked.mjs'

/** What the guard says, without the numbers of commits, which may have any digits in them. */
const withoutCommits = (said) => said.replace(/\b(?:[0-9a-f]{40}|[0-9a-f]{8})\b/g, '')

const REPOSITORY = fileURLToPath(new URL('../../..', import.meta.url))
let root
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'tgw-guard-')) })
afterEach(() => rmSync(root, { recursive: true, force: true }))

function put(name, content) {
  mkdirSync(dirname(join(root, name)), { recursive: true })
  writeFileSync(join(root, name), content)
  return name
}

it('finds map and survey data however it was brought in, and leaves the invented land alone', () => {
  // made up, and put together here so that this file is not a find itself
  const line = Array.from({ length: 10 }, (_, i) => i * 1.5 - 4)
  const outlines = `export default {"cx":[1,2],"lines":${JSON.stringify([line])}}`
  const names = [
    put('frontend/src/world/places/isle-data.js', outlines),
    put('frontend/world/isle.bin', mapFile()),
    put('docs/isle.png', mapFile()),
    put('survey/NN91.tif', 'II*'),
    put('frontend/reference.json', JSON.stringify({ generator: ['Overpass', 'API', 'by hand'].join(' ') })),
    put('frontend/.world/a.bin', 'x'),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
  const fine = [put('frontend/world/test/isle.bin', mapFile()), put('frontend/src/scene/board.ts', 'const SIZES: [[1, 2], [3, 4]]')]
  expect(strays(root, fine)).toEqual([])
})

it('finds the private files by name and by what is in them, wherever they are', () => {
  const names = [put('private-places.txt', 'A name'), put('notes/Homes-Private.md', 'A name'), put('quiet-round-homes.json', '{}'), put('docs/other.json', JSON.stringify({ isle: { home: { lat: 1.5, lng: 2.5 } } }))]
  expect(strays(root, names)).toHaveLength(4)
  expect(strays(root, [put('docs/fine.json', JSON.stringify({ home: true, lat: 1.5 }))])).toEqual([])
})

it('finds a private home that was once placed more closely than now, in the list, its maps or its pins', () => {
  const git = (...args) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).trim()
  const list = (lat, map = 1.23) => JSON.stringify({ sites: [{ id: 'isle', home: true, lat, lng: 2.35 }, { id: 'inn', lat: 1.23456, lng: 2 }, { id: 'manor', home: true, estate: [], lat: 1.234, lng: 2 }], maps: [{ id: 'isle-6', lat: map, lng: 2.35 }] })
  const keep = (text) => {
    put('frontend/world/sites.json', text)
    git('add', '-A')
    git('commit', '-qm', 'x')
    return git('rev-parse', 'HEAD')
  }
  git('init', '-q')
  const first = keep(list(1.23))
  const close = [keep(list(1.234)), keep(list(1.23, 1.234))]
  expect(strays(root)).toEqual(['frontend/world/sites.json: a private home, placed more closely than a kilometre'])
  const last = keep(list(1.24))
  expect(strays(root)).toEqual([])
  expect(oldSpotsSince(root, first).map(({ commit }) => commit)).toEqual(close)
  expect(oldSpotsSince(root, close[1])).toEqual([])
  expect(last).not.toBe(first)
  expect(tellsClosely(JSON.stringify({ base: { dreams: [{ id: 'isle', lat: 1.2, lng: 2.345 }] } }), ['isle'])).toBe(true)
})

it('wants work that once had a private home elsewhere to come to main as one new commit, and says no more than that on GitHub', { timeout: 60_000 }, () => {
  const git = (...args) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).trim()
  const keep = (lat) => {
    put('frontend/world/sites.json', JSON.stringify({ sites: [{ id: 'isle', home: true, lat, lng: 2.35 }, { id: 'manor', home: true, estate: [], lat, lng: 2 }], maps: [] }))
    git('add', '-A')
    git('commit', '-qm', 'x')
    return git('rev-parse', 'HEAD')
  }
  const guard = (where, ...args) => {
    const { GITHUB_ACTIONS: _, ...env } = process.env
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(REPOSITORY, 'frontend/tools/world/guard.mjs'), '--in', root, ...args], { encoding: 'utf8', env: { ...env, ...where } })
    return [status, stdout + stderr]
  }
  const GITHUB = { GITHUB_ACTIONS: 'true' }
  git('init', '-q')
  put('docs/a.md', 'x')
  git('add', '-A')
  git('commit', '-qm', 'x')
  const start = git('rev-parse', 'HEAD')
  const [old, now] = [keep(1.25), keep(1.23)] // two decimals each, as is allowed
  const [status, said] = guard({}, '--since', start)
  expect([status, said]).toEqual([0, expect.stringContaining('elsewhere than the list has it now')])
  expect(said).toContain(old.slice(0, 8))
  expect(guard({}, '--since', start, '--onto-main')[0]).toBe(1)
  for (const [more, code, kind] of [[[], 0, 'warning'], [['--onto-main'], 1, 'error']]) {
    const [ended, told] = guard(GITHUB, '--since', start, ...more)
    expect([ended, told.split('\n')[0]]).toEqual([code, `::${kind}::This must come to main as one new commit, never by a merge.`])
    expect(told).not.toMatch(/private|isle|sites|[0-9]/)
  }
  // as one new commit it is as it should be, and so is a branch that ends where the spot was still the old one
  expect(guard(GITHUB, '--since', old, '--onto-main')).toEqual([0, expect.not.stringContaining('::')])
  expect(guard({}, '--since', start, '--to', old, '--onto-main')[0]).toBe(0)
  expect(now).not.toBe(old)
  put('frontend/world/sites.json', JSON.stringify({ sites: [{ id: 'isle', home: true, lat: 1.234, lng: 2.35 }], maps: [] }))
  const [ended, told] = guard(GITHUB)
  expect([ended, told]).toEqual([1, expect.not.stringMatching(/private|kilometre/)])
})

it('finds an old spot in the middle of a map, in a copy of the list, for a home that has gone from it, and in a list that cannot be read', () => {
  const git = (...args) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).trim()
  const keep = (name, content) => {
    put(name, typeof content === 'string' ? content : JSON.stringify(content))
    git('add', '-A')
    git('commit', '-qm', 'x')
    return git('rev-parse', 'HEAD')
  }
  const list = 'frontend/world/sites.json'
  const isle = { id: 'isle', home: true, lat: 1.23, lng: 2.35 }
  const maps = [{ id: 'isle-5', lat: 1.23, lng: 2.35 }, { id: 'isle-inn-5', lat: 7, lng: 7 }]
  git('init', '-q')
  const start = keep('docs/a.md', 'x')
  const old = [
    keep(list, { sites: [isle], maps: [{ id: 'isle-5', lat: 1.25, lng: 2.35 }] }),
    keep('docs/copy.json', { dreams: [{ id: 'isle', lat: 1.26, lng: 2.35 }] }),
    keep(list, { sites: [isle, { id: 'lodge', home: true, lat: 3.1, lng: 3.1 }], maps }),
    keep(list, '{"sites": [<<<<'),
  ]
  keep(list, { sites: [isle], maps })
  keep('docs/other.json', { dreams: [{ id: 'isle', lat: 1.23, lng: 2.35 }, { id: 'inn', lat: 9, lng: 9 }] })
  expect(oldSpotsSince(root, start).map(({ commit }) => commit)).toEqual(old)
  // a branch from before there was a list is held against the one that is checked out
  const main = git('rev-parse', 'HEAD')
  git('checkout', '-q', '-b', 'early', start)
  const dreams = 'backend/internal/game/content/dreams.json'
  const early = [keep(dreams, [{ id: 'isle', lat: 1.27, lng: 2.35 }]), keep(dreams, [{ id: 'isle', lat: 1.23, lng: 2.35 }])]
  git('checkout', '-q', main)
  expect(oldSpotsSince(root, start, 'early').map(({ commit }) => commit)).toEqual(early.slice(0, 1))
})

const as = (...args) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const kept = (words = 'x') => { as('add', '-A'); as('commit', '-q', '--allow-empty', '-m', words); return as('rev-parse', 'HEAD') }
const LIST = 'frontend/world/sites.json'
// a made-up home in the middle of the sea
const SEA = { id: 'isle', home: true, lat: -41.27, lng: -133.52 }

it('looks at a copied list that comes alone, with no list of our own beside it', () => {
  as('init', '-q')
  put(LIST, JSON.stringify({ sites: [SEA], maps: [] }))
  const start = kept()
  put('docs/copy.json', JSON.stringify({ dreams: [{ ...SEA, lat: -41.29 }] }))
  const copied = kept()
  expect(oldSpotsSince(root, start)).toEqual([{ commit: copied, name: 'docs/copy.json', why: 'elsewhere than the list has it now' }])
})

it('finds a spot beside a private home in words, tables and code, says the file and the line, and lets by the listed spot', () => {
  put(LIST, JSON.stringify({ sites: [SEA, { id: 'manor', home: true, estate: [], lat: 12.34, lng: 56.78 }], maps: [] }))
  const table = (lat, lng) => `# Pins\n\n| Dream | Before | Now |\n|---|---|---|\n| \`isle\` | 7, 8 | ${lat}, ${lng} |\n`
  const [said, told] = [put('design/reports/pins.md', table(-41.28, -133.5)), put('design/reports/fine.md', table(-41.27, -133.52))]
  expect(strays(root, [said, told])).toEqual([`${said}:5: a private home, or a spot beside one that the list does not have`])
  const texts = ['lat: -41.3,\n  lng: -133.52', '{ lng: -133.51, name: "x", lat: -41.27 }', '41.28 S, 133.5 W', 'from 41, 133 to −41.262 | −133.531', '41°16′48″S 133°30′W', '-133.5217,-41.2683', '@-41.2683,-133.5217,15z']
  for (const [i, text] of texts.entries()) for (const kind of ['ts', 'go', 'md', 'txt', 'yml', 'json']) expect(strays(root, [put(`docs/a${i}.${kind}`, `\n${text}\n`)]), text).toEqual([expect.stringMatching(/^docs\/a\d\.\w+:[23]: a private home/)])
  const fine = ['-41.27, -133.52', '41.5, 133.5', '-41.27, -132.9', '41.28 and then 1, 2, 3 and 133.5', '12.35, 56.77', '141.28, 133.5', '41.281.1, 133.5']
  for (const [i, text] of fine.entries()) expect(strays(root, [put(`docs/b${i}.md`, text)]), text).toEqual([])
  expect(strays(root, [LIST])).toEqual([]) // it is not held against itself
  expect(besides([SEA])(`${'x\n'.repeat(3)}-41.28 -133.5\n\n-41.28 -133.5`)).toEqual([4, 6])
})

it('finds such a spot in an earlier commit, and on GitHub too says no more than the file and the line', { timeout: 60_000 }, () => {
  as('init', '-q')
  put(LIST, JSON.stringify({ sites: [SEA], maps: [] }))
  const start = kept()
  put('docs/a.md', 'x\n| -41.28 | -133.5 |')
  const then = kept()
  put('docs/a.md', 'x')
  kept()
  expect(strays(root)).toEqual([])
  expect(straysSince(root, start)).toEqual([{ commit: then, name: 'docs/a.md', line: 2 }])
  const run = (where) => spawnSync(process.execPath, [join(REPOSITORY, 'frontend/tools/world/guard.mjs'), '--in', root, '--since', start], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', ...where } })
  for (const where of [{}, { GITHUB_ACTIONS: 'true' }]) {
    const { status, stdout, stderr } = run(where)
    expect([status, stdout + stderr]).toEqual([1, expect.stringContaining('docs/a.md:2, as it was in')])
    expect(withoutCommits(stdout + stderr)).not.toMatch(/41|133/)
  }
  // while it is there, the log that anybody reads does not say what it is
  put('docs/a.md', 'x\n| -41.28 | -133.5 |')
  expect(run({ GITHUB_ACTIONS: 'true' }).stderr).toMatch(/^docs\/a\.md:2: may not be here\n/)
})

it('pushes no branch that puts a private home more closely than a kilometre, whatever is checked out, and only warns of one that had it elsewhere', { timeout: 60_000 }, () => {
  for (const name of ['.githooks/pre-push']) put(name, readFileSync(join(REPOSITORY, name)))
  chmodSync(join(root, '.githooks/pre-push'), 0o755)
  // the real guard, looking at this repository
  put('frontend/tools/world/guard.mjs', `import { spawnSync } from 'node:child_process'
delete process.env.GITHUB_ACTIONS // a push is made on somebody's own computer
const { status, stdout, stderr } = spawnSync(process.execPath, [${JSON.stringify(join(REPOSITORY, 'frontend/tools/world/guard.mjs'))}, '--in', process.cwd(), ...process.argv.slice(2)], { encoding: 'utf8' })
console.log(stdout + stderr)
process.exitCode = status`)
  put('.gitignore', 'far.git\n')
  const list = (site) => put(LIST, JSON.stringify({ sites: [{ ...SEA, ...site }], maps: [] }))
  as('init', '-q', '--initial-branch=main')
  as('init', '-q', '--bare', 'far.git')
  as('remote', 'add', 'origin', join(root, 'far.git'))
  list({})
  kept()
  as('push', '-q', 'origin', 'main')
  as('config', 'core.hooksPath', '.githooks')
  const push = (...what) => { try { return as('push', '-q', 'origin', ...what) } catch ({ stdout, stderr }) { return `stopped ${stdout}${stderr}` } }
  as('checkout', '-q', '-b', 'moved')
  list({ lat: -41.29 })
  kept()
  list({})
  kept()
  expect(push('moved')).toContain('elsewhere than the list has it now')
  expect(push('moved')).not.toContain('stopped')
  as('checkout', '-q', '-b', 'close')
  list({ lat: -41.271 })
  const close = kept()
  list({})
  kept()
  expect(strays(root)).toEqual([])
  expect(closeSpots(root, 'origin')).toEqual([{ commit: close, name: LIST, why: 'more closely than a kilometre' }])
  as('checkout', '-q', 'main')
  const said = push('close')
  expect(said).toMatch(/^stopped .*Nothing was pushed/s)
  expect(withoutCommits(said)).not.toMatch(/41\.27|133/)
  // once it is public, nothing that is pushed later brings it back, so later work is not held up
  as('push', '-q', '--no-verify', 'origin', 'close')
  as('checkout', '-q', 'close')
  put('docs/more.md', 'x')
  kept()
  expect(push('close')).not.toContain('stopped')
  put(LIST, '{"sites": [<<<<')
  kept()
  list({})
  kept()
  expect(push('close')).toMatch(/^stopped .*cannot be read/s)
})

it('looks for the names on the owner\'s own list in all that is pushed, and never says which, nor where the list is', { timeout: 60_000 }, () => {
  const away = mkdtempSync(join(tmpdir(), 'tgw-unsaid-'))
  try {
    const unsaid = join(away, 'names.txt')
    writeFileSync(unsaid, 'Château Quillfeather, 1.5, 2.5\n\nOld Mossgrove\n')
    as('init', '-q', '--initial-branch=main')
    kept('The start')
    as('update-ref', 'refs/remotes/origin/main', 'HEAD')
    put('docs/a.md', 'Nothing.\nNear the chateau\nquillfeather, they say.\n')
    const first = kept('More\n\nAs at Old-Mossgrove.').slice(0, 8)
    put('docs/a.md', 'Nothing.')
    put('docs/old_mossgrove.md', 'x')
    const second = kept('Less').slice(0, 8)
    expect(readUnsaid(root, {})).toBeNull()
    as('config', 'tgw.unsaid', unsaid)
    const names = readUnsaid(root, {})
    expect(names).toEqual(['Château Quillfeather', 'Old Mossgrove'])
    expect(readUnsaid(root, { TGW_UNSAID: unsaid })).toEqual(names)
    expect(readUnsaid(root, { GITHUB_ACTIONS: 'true', TGW_UNSAID: unsaid })).toBeNull()
    writeFileSync(unsaid, '\uFEFFOld Mossgrove , 1.5, 2.5\r\nDunroamin, 1.5 -2.5\n')
    expect(() => readUnsaid(root, { TGW_UNSAID: unsaid })).toThrow(/^Line 2 of the list of names that are never said has a position that cannot be read/)
    writeFileSync(unsaid, '\uFEFFOld Mossgrove , 1.5, 2.5\r\n')
    expect(readUnsaid(root, { TGW_UNSAID: unsaid })).toEqual(['Old Mossgrove'])
    expect(unsaidSince(root, 'origin', names).sort()).toEqual([`docs/a.md:2 in ${first}`, `line 3 of what ${first} says of itself`, `the name of a file in ${second}`].sort())
    as('-c', 'tag.gpgsign=false', 'tag', '-a', 'v1', '-m', 'For old mossgrove')
    expect(unsaidSince(root, 'origin', names, 'v1')).toHaveLength(4)
    const { GITHUB_ACTIONS: _, ...env } = process.env
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(REPOSITORY, 'frontend/tools/world/guard.mjs'), '--in', root, '--remote', 'origin'], { encoding: 'utf8', env })
    expect([status, stdout + stderr]).toEqual([1, expect.not.stringMatching(/quillfeather|mossgrove|tgw-unsaid|names\.txt/i)])
    expect(unsaidIn(names)('mossgrove, oldest mossgroves, a château')).toEqual([])
    expect(unsaidIn([])('anything')).toEqual([])
    writeFileSync(join(root, 'names.txt'), 'x')
    expect(() => readUnsaid(root, { TGW_UNSAID: 'names.txt' })).toThrow('outside the repository')
    expect(readUnsaid(root, { TGW_UNSAID: join(away, 'gone.txt') })).toBeNull()
  } finally {
    rmSync(away, { recursive: true, force: true })
  }
})

it('says in one line that a clone pushes without the guard, and not in Check, nor where it was only downloaded', () => {
  const quiet = mkdtempSync(join(tmpdir(), 'tgw-plain-'))
  try {
    expect(unhooked(quiet, {})).toBeNull()
  } finally {
    rmSync(quiet, { recursive: true, force: true })
  }
  as('init', '-q')
  put('.githooks/pre-push', 'x')
  put('frontend/a.txt', 'x')
  expect(unhooked(join(root, 'frontend'), {})).toMatch(/^[^\n]+git config core\.hooksPath \.githooks$/)
  expect(unhooked(root, { CI: 'true' })).toBeNull()
  as('config', 'core.hooksPath', '.git/hooks')
  expect(unhooked(root, {})).not.toBeNull()
  as('config', 'core.hooksPath', '.githooks')
  expect(unhooked(join(root, 'frontend'), {})).toBeNull()
})

it('looks at each branch before it is pushed, main from where it was and any other from main', { timeout: 60_000 }, () => {
  const git = (...args) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  put('.githooks/pre-push', readFileSync(join(REPOSITORY, '.githooks/pre-push')))
  chmodSync(join(root, '.githooks/pre-push'), 0o755)
  // stands in for the guard, writes down what it was asked and refuses a commit that says so
  put('frontend/tools/world/guard.mjs', `import { appendFileSync, existsSync } from 'node:fs'
appendFileSync('asked.txt', process.argv.slice(2).join(' ') + '\\n')
process.exitCode = existsSync('bad.txt') ? 1 : 0`)
  put('.gitignore', 'asked.txt\nbad.txt\nfar.git\n')
  git('init', '-q', '--initial-branch=main')
  git('init', '-q', '--bare', 'far.git')
  git('remote', 'add', 'origin', join(root, 'far.git'))
  const commit = () => { git('add', '-A'); git('commit', '-q', '--allow-empty', '-m', 'x'); return git('rev-parse', 'HEAD') }
  const first = commit()
  git('push', '-q', 'origin', 'main')
  git('config', 'core.hooksPath', '.githooks')
  const second = commit()
  git('push', '-q', 'origin', 'main')
  git('checkout', '-q', '-b', 'side')
  const third = commit()
  git('push', '-q', 'origin', 'side')
  git('push', '-q', 'origin', '--delete', 'side')
  const asked = () => readFileSync(join(root, 'asked.txt'), 'utf8').trim().split('\n')
  expect(asked()).toEqual([`--since ${first} --to ${second} --remote origin --ref refs/heads/main --onto-main`, `--since origin/main --to ${third} --remote origin --ref refs/heads/side`])
  git('tag', 'v1', first)
  git('push', '-q', 'origin', 'v1:refs/tags/v2')
  expect(asked().at(-1)).toBe(`--since origin/main --to ${first} --remote origin --ref refs/tags/v2`)
  put('bad.txt', 'x')
  expect(() => git('push', '-q', 'origin', 'side', 'side:more')).toThrow()
  expect(asked()).toHaveLength(4)
})

// Made up, and worked out here rather than written down, so that this file is not a find itself.
const ring = (size, fine, points = 12) => Array.from({ length: points }, (_, i) => [size * Math.cos(i), size * Math.sin(i) + 0.5].map((v) => +v.toFixed(fine)))
const degrees = ring(0.01, 6).map(([x, y]) => [x + 1.000001, y + 2.000001].map((v) => +v.toFixed(6)))
const named = (points, x, y) => points.map(([a, b]) => ({ [x]: a, [y]: b }))
/** The same points as they are written in other ways, which each hid them from an earlier check. */
const hidden = (points) => [
  ['in a string', `export const LINE = '${points.map((point) => point.join()).join(' ')}'`],
  ['as a path', `<path d="M${points.map((point) => point.join(' ')).join('L')}Z"/>`],
  ['as well-known text', `${['POLY', 'GON'].join('')}((${points.map((point) => point.join(' ')).join(', ')}))`],
  ['with every number in quotes', JSON.stringify(points.map((point) => point.map(String)))],
  ['with four numbers each', JSON.stringify(points.map((point) => [...point, 0, 1]))],
  ['with something beside each', JSON.stringify(points.map(([x, z], i) => ({ id: `n${i}`, x, z })))],
  ['with something between', JSON.stringify(points.map(([x, z], i) => ({ x, name: `n${i}`, z })))],
  ['as calls', `[${points.map(([x, y]) => `new Vector2(${x}, ${y})`).join(', ')}]`],
  ['with exponents', JSON.stringify(points).replace(/[\d.]+/g, (number) => (+number).toExponential())],
  ['with a remark on each', `[\n${points.map((point, i) => `  ${JSON.stringify(point)}, // the ${i}th`).join('\n')}\n]`],
  ['in a table with names', `name,x,y\n${points.map((point, i) => `n${i},${point.join()}`).join('\n')}`],
]
/** As Google and others write a line, in letters. */
const encoded = (points) => points.map((point, i) => point.map((v, k) => Math.round(v * 1e5) - (i ? Math.round(points[i - 1][k] * 1e5) : 0))).flat().map((step) => {
  let [left, letters] = [step < 0 ? ~(step << 1) : step << 1, '']
  for (; left >= 32; left >>= 5) letters += String.fromCharCode((32 | (left & 31)) + 63)
  return letters + String.fromCharCode(left + 63)
}).join('')
it.each([
  ['one list of numbers', JSON.stringify({ line: ring(300, 1).flat() })],
  ['one list with no name', `export default ${JSON.stringify(ring(40, 1).flat())}`],
  ['one list over many lines', JSON.stringify(ring(300, 0).flat(), null, 2)],
  ['a short list in degrees', JSON.stringify(degrees.slice(0, 5).flat())],
  ['points in pairs', `const LINE = ${JSON.stringify(ring(300, 1))}`],
  ['points in pairs over many lines', JSON.stringify({ line: ring(300, 1) }, null, 2)],
  ['points with their height', JSON.stringify(ring(300, 1).map((point) => [...point, 12]))],
  ['a few points in degrees', JSON.stringify(degrees.slice(0, 5))],
  ['many points close together', JSON.stringify(ring(40, 1, 30))],
  ['points with names', JSON.stringify(named(ring(300, 1), 'x', 'z'))],
  ['points with names in degrees', JSON.stringify(named(degrees, 'lat', 'lon'))],
  ['a bare geometry', JSON.stringify({ type: 'Polygon', coordinates: [ring(3, 1, 5)] })],
  ['one feature', JSON.stringify({ type: 'Feature', geometry: { type: 'LineString', coordinates: ring(3, 1, 3) } })],
  ['a geometry in code', `export const isle = { type: 'Point', ${'coordinates'}: [1, 2] }`],
  ...hidden(ring(300, 1, 40)).map(([how, text]) => [`forty points, ${how}`, text]),
  ...hidden(degrees).map(([how, text]) => [`a dozen points in degrees, ${how}`, text]),
  ['two hundred short outlines', JSON.stringify(Array.from({ length: 200 }, (_, i) => ring(150 + i / 2, 0, 7)))],
  ['two hundred short outlines, each in one list', JSON.stringify(Array.from({ length: 200 }, (_, i) => ring(150 + i / 2, 0, 7).flat()))],
  ['seven of one and seven of the other', JSON.stringify({ up: degrees.slice(0, 7).map(([x]) => x), along: degrees.slice(0, 7).map(([, y]) => y) })],
  ['a line in letters', JSON.stringify({ line: encoded(degrees) })],
  ['the arcs of a small topology', JSON.stringify({ type: ['Topo', 'logy'].join(''), arcs: [[[1, 2], [3, 4]]] })],
  ['rows of a table with no end to the last', `x,y\n${ring(3, 1).slice(0, 8).map((point) => point.join(',')).join('\n')}`],
  ['rows of a table with names', `name,x,y\n${ring(3, 1).map(([x, y], i) => `"The place, ${i}",${x},${y}`.replace(', ', ' ')).join('\n')}\n`],
  ['rows of a table', `x,y\n${ring(3, 1).map((point) => point.join(',')).join('\n')}\n`],
])('finds the outline of a place written as %s', (_, text) => {
  const names = [put('docs/isle.json', text), put('docs/isle.txt', text), put('frontend/src/isle.ts', text), put('backend/isle.go', text)]
  expect(strays(root, names)).toEqual(names.map((name) => expect.stringContaining(`${name}: the outlines of a place`)))
})

it('takes no small shape of our own for a place, and finds nothing in the whole repository', () => {
  const models = [ring(3, 2, 20), ring(40, 1, 7), [0, 1, 2, 2, 1, 3, 3, 1, 0, 0, 2, 3, 1, 1, 0, 2, 3, 3], { lat: 1.234567, lng: 2.345678 }]
  expect(strays(root, models.map((model, i) => put(`frontend/src/model-${i}.ts`, `const MODEL = ${JSON.stringify(model)}`)))).toEqual([])
  expect(strays(REPOSITORY)).toEqual([])
}, 60_000)

it('looks into every kind of file that has words in it, and refuses those that are only ever maps by their names', () => {
  const text = JSON.stringify(degrees)
  const written = ['go', 'svg', 'md', 'html', 'css', 'py', 'yaml', 'yml', 'xml', 'ndjson', 'tsv', 'sh', 'toml', 'anything'].map((kind) => put(`docs/isle.${kind}`, text))
  expect(strays(root, [...written, put('docs/isle', text)])).toHaveLength(written.length + 1)
  expect(strays(root, [put('docs/wide.txt', Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]))])).toHaveLength(1)
  const maps = ['gpx', 'kml', 'KMZ', 'gml', 'wkt', 'topojson', 'geojsonl', 'shp', 'dbf'].map((kind) => put(`docs/isle.${kind}`, 'x'))
  expect(strays(root, maps)).toEqual(maps.map((name) => `${name}: survey or map data`))
})

it('lets by our own lists of where the places in the game are, and no shape of a place among them', () => {
  const name = 'backend/internal/game/content/places.json'
  const single = degrees.map(([lat, lng], i) => ({ id: `n${i}`, lat, lng }))
  expect(strays(root, [put(name, JSON.stringify(single))])).toEqual([])
  expect(strays(root, [put('docs/places.json', JSON.stringify(single))])).toHaveLength(1)
  for (const shape of [degrees, degrees.flat(), ring(300, 1)]) expect(strays(root, [put(name, JSON.stringify({ single, shape }))])).toHaveLength(1)
})

it('lets by the few points of a house we modelled by hand, and still finds a place written into the same files', () => {
  const name = 'frontend/src/world/places/gleneagles/house/measures.ts'
  const wing = JSON.stringify(ring(120, 1))
  expect(strays(root, [put(name, `const WING = ${wing}`)])).toEqual([])
  expect(strays(root, [put('frontend/src/world/places/gleneagles/house/wing.ts', `const WING = ${wing}`)])).toHaveLength(1)
  for (const shape of [degrees, degrees.flat(), ring(300, 1, 40), Array.from({ length: 200 }, (_, i) => ring(150 + i / 2, 0, 7))]) {
    expect(strays(root, [put(name, `const WING = ${wing}\nconst SHAPE = ${JSON.stringify(shape)}`)])).toHaveLength(1)
  }
})

const BUILT = 'frontend/src/world/places/built/isle/garden.ts'
const list = (points, write) => `export const LIST = [\n${points.map(write).join(',\n')},\n]\n`
/** An L with a wing at each end, whose corners are all square, and turned a little. */
const house = [[0, 0], [30, 0], [30, 8], [42, 8], [42, 20], [30, 20], [30, 14], [12, 14], [12, 26], [0, 26]].map(([u, v]) => [+(u * 0.96 - v * 0.28 + 4).toFixed(1), +(u * 0.28 + v * 0.96 - 9).toFixed(1)])
it.each([
  ['seventy spots with something beside each', list(ring(90, 1, 70), ([u, v]) => `  { at: [${u}, ${v}], high: 12 }`)],
  ['seventy spots with their height', list(ring(90, 1, 70), ([u, v]) => `  { at: [${u}, 3, ${v}] }`)],
  ['the middles of seventy ovals', list(ring(90, 1, 70), ([u, v]) => `  ...oval([${u}, ${v}], 2, 3)`)],
  ['the corners of a building', list(house, ([u, v]) => `  { at: [${u}, ${v}] }`)],
  ['hundreds of spots in many lists', Array.from({ length: 30 }, (_, i) => list(ring(20 + i, 1, 9), ([u, v]) => `{ at: [${u}, ${v}] }`)).join('')],
  ['packed numbers', `const LAND = '${Buffer.from(Float32Array.from(ring(90, 3, 60).flat()).buffer).toString('base64')}'`],
  ['packed numbers in pieces', `const LAND = ${Buffer.from(Float32Array.from(ring(90, 3, 60).flat()).buffer).toString('base64').match(/.{1,60}/g).map((each) => `'${each}'`).join(' + ')}`],
])('finds what was copied from a map into a place built by hand: %s', (_, text) => {
  expect(copiedIn(text)).not.toBe('')
  expect(strays(root, [put(BUILT, text)])).toHaveLength(1)
})

it('lets by what somebody sets down by hand: a row of lamps, an avenue, a grove, beds along a path', () => {
  const along = (n, wide) => Array.from({ length: n }, (_, i) => [(i % 2 ? 1 : -1) * wide, 20 + Math.floor(i / 2) * 9])
  const fine = [
    list(along(48, 4), ([u, v]) => `  { u: ${u}, at: [${u}, ${v}], high: 14 }`), list(Array.from({ length: 40 }, (_, i) => [i * 6, 12]), ([u, v]) => `{ at: [${u}, ${v}] }`),
    list(ring(60, 1, 45), ([u, v]) => `{ at: [${u}, ${v}], high: 9 }`), list(house.slice(0, 6), ([u, v]) => `{ at: [${u}, ${v}] }`),
    "const FINISH = 'aVeryLongNameOfAFinish2ThatNobodyWouldEverWriteDown'",
  ]
  for (const text of fine) expect(strays(root, [put(BUILT, text)])).toEqual([])
})

it('refuses a photograph outside the folders of our own', () => {
  const names = ['frontend/src/world/places/built/isle/plan.png', 'docs/plan.jpg', 'frontend/public/plan.JPEG', 'plan.png'].map((name) => put(name, 'x'))
  expect(strays(root, names)).toEqual(names.map((name) => `${name}: a picture outside the folders of our own`))
  expect(strays(root, ['docs/images/hero.jpg', 'design/reports/house/hall.jpg', 'frontend/public/social.jpg', 'frontend/public/icons/icon.png'].map((name) => put(name, 'x')))).toEqual([])
})

it('refuses a picture that says more than it shows, whatever it is called and wherever it is', () => {
  const size = (n, little) => { const four = Buffer.alloc(4); little ? four.writeUInt32LE(n) : four.writeUInt32BE(n); return four }
  const all = (...parts) => Buffer.concat(parts.map((part) => (typeof part === 'string' ? Buffer.from(part, 'latin1') : part)))
  const png = (...chunks) => all('\x89PNG\r\n\x1a\n', ...['IHDR', ...chunks, 'IDAT', 'IEND'].map((kind) => all(size(3), kind, 'abc', size(0))))
  const webp = (...chunks) => { const body = all('WEBP', ...['VP8X', ...chunks].map((kind) => all(kind, size(3, true), 'abc\0'))); return all('RIFF', size(body.length, true), body) }
  const part = (kind, words) => all(Buffer.from([0xff, kind, 0, words.length + 2]), words)
  const drawn = all(part(0xda, 'x'), Buffer.from([1, 0xff, 0, 0xff, 0xd3, 0xe1, 0xff, 0xd9]))
  const jpeg = (...parts) => all('\xff\xd8', part(0xe0, 'JFIF\0'), part(0xe2, 'ICC_PROFILE\0'), ...parts, drawn)
  const avif = (words) => all(size(20), 'ftypavif', size(0), words)
  const plain = { 'a.png': png('iCCP', 'tIME'), 'a.webp': webp('ICCP'), 'a.jpg': jpeg(), 'b.jpg': avif('meta') }
  const names = (pictures) => Object.entries(pictures).map(([name, bytes]) => put(`docs/images/${name}`, bytes))
  expect(strays(root, names(plain))).toEqual([])
  const telling = {
    'c.png': png('eXIf'), 'd.png': png('tEXt'), 'e.png': png('zTXt'), 'f.webp': png('iTXt'), 'g.png': all(png(), 'more'),
    'h.webp': webp('EXIF'), 'i.webp': webp('XMP '), 'j.webp': all(webp(), 'more'),
    'k.jpg': jpeg(part(0xe1, 'Exif\0\0')), 'l.jpg': jpeg(part(0xe1, 'http://ns.adobe.com/xap/1.0/')), 'm.jpg': jpeg(part(0xfe, 'by me')), 'n.jpg': jpeg(part(0xed, 'Photoshop 3.0')), 'o.jpg': all(jpeg(), 'more'),
    'p.jpg': avif('infe Exif'), 'q.jpg': all('GIF89a', '\x21\xfeby me'), 'r.webp': webp('<x:xmpmeta'), 's.webp': webp('NOTE'),
  }
  const found = strays(root, names(telling))
  expect(found.map((each) => each.split(':')[0])).toEqual(names(telling))
  for (const each of found) expect(each).toContain('a picture that carries')
})

it('reads what commits and tags say of themselves as it reads a file', { timeout: 60_000 }, () => {
  as('init', '-q')
  put(LIST, JSON.stringify({ sites: [SEA], maps: [] }))
  const start = kept()
  const say = (words) => { as('commit', '-q', '--allow-empty', '-m', words); return as('rev-parse', 'HEAD') }
  say('Two sizes, 41.28 and then 1, 2, 3 and 133.5')
  as('tag', '-a', 'fine', '-m', 'The first release, 1.2.3')
  expect(toldSince(root, start)).toEqual([])
  const told = say('Move the isle\n\nIt was at -41.28, -133.5')
  const clean = say('Nothing to see')
  as('tag', '-a', 'v1', '-m', 'With the isle at 41.28 S, 133.5 W')
  as('tag', 'at-41.28,-133.5')
  const places = Array.from({ length: 10 }, (_, i) => `${i + 3}.${12345 + i}`).join(', ')
  const list = say(`Ten of them: ${places}`)
  const found = toldSince(root, start)
  expect(found).toHaveLength(4)
  expect(found).toEqual(expect.arrayContaining([{ what: told.slice(0, 8), line: 3 }, { what: list.slice(0, 8), line: 1 }, { what: `the tag ${as('rev-parse', 'v1').slice(0, 8)}`, line: expect.any(Number) }, { what: `the tag ${clean.slice(0, 8)}`, line: 1 }]))
  // as before a push of a tag that is nowhere else yet
  expect(toldSince(root, clean, as('rev-parse', 'v1'))).toEqual([expect.objectContaining({ what: expect.stringContaining('the tag') })])
  for (const where of [{}, { GITHUB_ACTIONS: 'true' }]) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(REPOSITORY, 'frontend/tools/world/guard.mjs'), '--in', root, '--since', start], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', ...where } })
    expect([status, stderr]).toEqual([1, expect.stringContaining('says of itself')])
    expect(stdout + stderr).not.toMatch(/41\.2|133\.5|12345/)
  }
})

it('always reads the name and the words of a tag that is pushed, and the name of a branch, where main has the commit already', { timeout: 60_000 }, () => {
  as('init', '-q', '--initial-branch=main')
  put(LIST, JSON.stringify({ sites: [SEA], maps: [] }))
  const main = kept()
  const tag = (...args) => as('-c', 'tag.gpgsign=false', 'tag', ...args)
  tag('fine')
  tag('-a', 'well', '-m', 'The first release, 1.2.3')
  for (const ref of ['refs/tags/fine', 'refs/tags/well', 'refs/heads/main', 'refs/heads/claude/isle-2']) expect(toldSince(root, main, undefined, ref), ref).toEqual([])
  tag('-a', 'v1', '-m', 'With the isle at 41.28 S, 133.5 W')
  tag('-a', 'v2', '-m', 'Nothing by itself', 'v1')
  tag('-a', 'at-41.28,-133.5', '-m', 'Nothing in the words')
  tag('by-41.28,-133.5')
  for (const ref of ['refs/tags/v1', 'refs/tags/v2', 'refs/tags/at-41.28,-133.5', 'refs/tags/by-41.28,-133.5', 'refs/heads/isle/41.28_133.5']) {
    expect(toldSince(root, main, undefined, ref), ref).not.toEqual([])
    for (const where of [{}, { GITHUB_ACTIONS: 'true' }]) {
      const { status, stdout, stderr } = spawnSync(process.execPath, [join(REPOSITORY, 'frontend/tools/world/guard.mjs'), '--in', root, '--since', main, '--ref', ref], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', ...where } })
      expect([status, stderr], ref).toEqual([1, expect.stringContaining('says of itself')])
      expect(stdout + stderr).not.toMatch(/41\.2|133\.5/)
    }
  }
  // the hook is told what is pushed and what it will be called there, which need not be its name here
  expect(toldSince(root, main, as('rev-parse', 'v1'), 'refs/tags/fine')).toHaveLength(1)
  expect(toldSince(root, main, main, 'refs/tags/by-41.28,-133.5')).toEqual([{ what: `the tag ${main.slice(0, 8)}`, line: 1 }])
  expect(() => toldSince(root, main, undefined, 'refs/tags/gone')).toThrow()
  // two that stand at one commit are two names
  const next = kept()
  tag('near-41.28,-133.5')
  tag('zz')
  expect(toldSince(root, main)).toEqual([{ what: `the tag ${next.slice(0, 8)}`, line: 1 }])
})

it('stops a push for the name of a tag or a branch, and for a name on the owner\'s own list in either', { timeout: 60_000 }, () => {
  const away = mkdtempSync(join(tmpdir(), 'tgw-unsaid-'))
  try {
    writeFileSync(join(away, 'names.txt'), 'Old Mossgrove\n')
    put('.githooks/pre-push', readFileSync(join(REPOSITORY, '.githooks/pre-push')))
    chmodSync(join(root, '.githooks/pre-push'), 0o755)
    put('frontend/tools/world/guard.mjs', `import { spawnSync } from 'node:child_process'
delete process.env.GITHUB_ACTIONS
const { status, stdout, stderr } = spawnSync(process.execPath, [${JSON.stringify(join(REPOSITORY, 'frontend/tools/world/guard.mjs'))}, '--in', process.cwd(), ...process.argv.slice(2)], { encoding: 'utf8' })
console.log(stdout + stderr)
process.exitCode = status`)
    put('.gitignore', 'far.git\n')
    put(LIST, JSON.stringify({ sites: [SEA], maps: [] }))
    as('init', '-q', '--initial-branch=main')
    as('init', '-q', '--bare', 'far.git')
    as('remote', 'add', 'origin', join(root, 'far.git'))
    kept()
    as('push', '-q', 'origin', 'main')
    as('config', 'core.hooksPath', '.githooks')
    as('config', 'tgw.unsaid', join(away, 'names.txt'))
    const push = (what) => { try { as('push', '-q', 'origin', what); return 'pushed' } catch ({ stdout, stderr }) { return stdout + stderr } }
    as('tag', 'v1')
    as('-c', 'tag.gpgsign=false', 'tag', '-a', 'v2', '-m', 'For old mossgrove')
    as('-c', 'tag.gpgsign=false', 'tag', '-a', 'v3', '-m', 'Around it', 'v2')
    for (const what of ['v1', 'main:refs/heads/side']) expect(push(what), what).toBe('pushed')
    for (const what of ['v1:refs/tags/at-41.28,-133.5', 'main:refs/heads/at-41.28,-133.5']) expect(push(what), what).toContain('says of itself')
    for (const what of ['v1:refs/tags/old-mossgrove', 'main:refs/heads/to/old_mossgrove', 'v2', 'v3']) expect(push(what).replace(/^.*(?:->|refs\/).*$/gm, ''), what).toMatch(/Nothing was pushed, as a name that is never said is in it:\n {2}(?!.*mossgrove)/)
    for (const what of [':refs/tags/v1', ':refs/heads/side']) expect(push(what), what).toBe('pushed')
  } finally {
    rmSync(away, { recursive: true, force: true })
  }
})

it('is started on GitHub by every push, of a tag too, and is told what was pushed', () => {
  const flow = readFileSync(join(REPOSITORY, '.github/workflows/guard.yml'), 'utf8')
  expect(flow).toMatch(/^on: push$/m) // without a list of branches, which would leave out the tags
  expect(flow).toContain('REF: ${{ github.ref }}')
  expect(flow).toMatch(/guard\.mjs --since "\$SINCE" --ref "\$REF"/)
  expect(flow).toContain('git fetch --force origin "$REF:$REF"')
})

it('is quick, whatever it is given', () => {
  const inside = (depth) => Array.from({ length: depth }).reduce((all) => ({ all }), ring(9, 1, 7))
  const texts = [
    ...[1, 2, 3, 8].flatMap((depth) => [2, 4].map((wide) => JSON.stringify(inside(depth), null, wide))),
    ...['7', '1.', '1,', '1 ', ' ', '\n', '[', '[1,', '[1 ', '{x:1', '{"x":1,', '(', '-', '/*', '/*/', '//', '# ', '"', '`a', 'a', 'x:', '_', '~', '"~', 'M1', 'POINT(', ',;', '1e5', '"1"', 'at:[1,2]', 'oval([1,2],', '"aB3'].map((piece) => piece.repeat(200_000 / piece.length)),
  ]
  for (const text of texts) {
    const start = performance.now()
    outlineIn(text)
    copiedIn(text)
    expect(performance.now() - start, JSON.stringify(text.slice(0, 30))).toBeLessThan(2000)
  }
}, 60_000)

it('lets by the twelve ground plans we drew for the towns, and nothing else in their folder', () => {
  const at = 'frontend/src/scene/town/plans/'
  const outlines = JSON.stringify({ blocks: [Array.from({ length: 10 }, (_, i) => i * 3)] })
  expect(strays(root, [put(`${at}harbour-1.json`, outlines), put(`${at}market-2.json`, outlines)])).toEqual([])
  const others = [put(`${at}harbour-3.json`, outlines), put(`${at}real.json`, outlines), put('docs/harbour-1.json', outlines), put(`${at}hill-1.json`, mapFile())]
  expect(strays(root, others)).toHaveLength(others.length)
})

it.each([['frontend/src/scene/world/stills/', 'the-gleneagles-hotel.webp'], ['frontend/src/scene/skyDinner/stills/', 'city.webp']])('lets by the approved stills in %s alone, and only as they were approved', (at, real) => {
  const bytes = readFileSync(join(REPOSITORY, at, real))
  expect(strays(root, [put(at + real, bytes)])).toEqual([])
  const names = [put(`${at}another.webp`, bytes), put(`${at}more/${real}`, bytes)]
  expect(strays(root, names)).toEqual(names.map((name) => `${name}: not one of the approved stills`))
  bytes[bytes.length - 1] ^= 1
  expect(strays(root, [put(at + real, bytes)])).toEqual([`${at}${real}: not one of the approved stills`])
})

it('finds an archive of maps, and data from OpenStreetMap by its name or by what is in it, even beside the invented land', () => {
  const data = JSON.stringify({ licence: 'any', elements: [{ type: 'way', id: 1 }] })
  const names = [
    put('world-isle-2.tar', 'x'), put('docs/isle.TAR.gz', 'x'), put('frontend/world/test/isle.tgz', 'x'),
    put('isle-openstreetmap.json', '{}'), put('frontend/world/test/isle-openstreetmap.json.gz', 'x'), put('docs/renamed.json', data),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
})

it('lets nothing but the invented land into its folder, whatever it is called', () => {
  const at = 'frontend/world/test/'
  const names = [put(`${at}real.bin`, mapFile({ sources: ['invented', 'openstreetmap'] })), put(`${at}notes.json`, '{}'), put(`${at}broken.bin`, 'TGWP')]
  expect(strays(root, names)).toEqual(names.map((name) => `${name}: not the invented land`))
})

it('finds an archive by how it begins and data by what is in it, under any other name', () => {
  const data = JSON.stringify({ elements: [{ type: 'way', id: 1 }] })
  const names = [
    put('docs/a.json.gz', 'x'), put('docs/a.zip', 'x'), put('docs/isle.bak', 'x'), put('docs/a.txt', data), put('docs/raw.JSON', data),
    put('docs/a.dat', writeTar([{ name: 'a.bin', bytes: Buffer.from('x') }])), put('docs/b.dat', 'PK\x03\x04'), put('docs/c.dat', Buffer.from([0x1f, 0x8b, 8])),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
})

it('finds what was added and taken out again, in any commit since another, and says no more than where', { timeout: 60_000 }, () => {
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Ada', '-c', 'user.email=ada@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).trim()
  const commit = (words) => { git('add', '--all', '--force'); git('commit', '--quiet', '--allow-empty', '-m', words); return git('rev-parse', 'HEAD') }
  const take = (name) => rmSync(join(root, name))
  git('init', '--quiet', '--initial-branch=main')
  put('docs/before.tif', 'II*')
  commit('Before')
  take('docs/before.tif')
  const start = commit('The start')
  put('docs/ours.md', 'Nothing much.')
  commit('Ours')
  const [map, line] = [put('docs/a map.bin', mapFile()), put('frontend/src/isle.ts', `const LINE = ${JSON.stringify(degrees)}`)]
  const first = commit('A map')
  take(map)
  put(line, 'const LINE = []')
  commit('No map')
  git('checkout', '--quiet', '-b', 'side', start)
  put('docs/theirs.md', 'Nothing either.')
  commit('Theirs')
  git('checkout', '--quiet', 'main')
  git('merge', '--quiet', '--no-commit', 'side')
  const zip = put('docs/isle.zip', 'x') // which neither side had
  const merge = commit('Both')
  take(zip)
  commit('Neither')
  expect(strays(root, ['docs/ours.md', 'docs/theirs.md', line])).toEqual([])
  const found = straysSince(root, start)
  const inOrder = (all) => all.map(({ commit: at, name }) => `${name} ${at}`).sort()
  expect(inOrder(found)).toEqual(inOrder([{ commit: first, name: map }, { commit: first, name: line }, { commit: merge, name: zip }]))
  expect(Object.keys(found[0]).sort()).toEqual(['commit', 'name'])
  expect(straysSince(root, 'HEAD')).toEqual([])
  expect(() => straysSince(root, 'nowhere')).toThrow()
})

it('keeps archives and extracts from being added to git by accident', () => {
  const ignored = (name) => spawnSync('git', ['check-ignore', '--quiet', '--no-index', name], { cwd: REPOSITORY }).status === 0
  for (const name of ['world-isle-2.tar', 'frontend/world/isle.tar.gz', 'docs/isle.tgz', 'frontend/isle-openstreetmap.json', 'isle-openstreetmap.json.gz', 'a.laz', 'survey/a.tif', 'scotland.osm.pbf', 'a.geojson', 'docs/a.zip', 'isle.bak']) expect(ignored(name), name).toBe(true)
  expect(ignored('frontend/world/world.lock.json')).toBe(false)
})

it('finds an archive, a painted map, raw heights and outlines written as pairs', () => {
  const ring = JSON.stringify([Array.from({ length: 5 }, (_, i) => [i * 5.5 - 4, i])])
  const names = [
    put('world-isle-1.tar', 'x'), put('frontend/isle.tgz', 'x'),
    put('frontend/world/6-colour.webp', 'x'), put('docs/6-land.bin', 'x'),
    put('frontend/src/isle.ts', `export const buildings = ${ring}`), put('frontend/src/isle.json', `{"buildings": ${ring}}`),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
  expect(strays(root, [put('frontend/public/dreams/cabin.webp', 'x'), put('frontend/src/scene/textures/deck.webp', 'x')])).toEqual([])
})

it('lets nothing hide among the invented land', () => {
  const names = [
    put('frontend/world/test/real.bin', mapFile({ sources: ['openstreetmap'] })),
    put('frontend/world/test/mixed.bin', mapFile({ sources: ['invented', 'openstreetmap'] })),
    put('frontend/world/test/6-land.bin', 'x'), put('frontend/world/test/world-isle-1.tar', 'x'),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
})

// It opens every file in git, which takes over half a minute on a busy laptop.
it('is satisfied with the repository as it is', { timeout: 120_000 }, () => {
  expect(strays(REPOSITORY)).toEqual([])
})

it('fails a bundle of more than 300 MB, well before the server would refuse it', () => {
  put('page/index.html', 'x')
  expect(tooLarge(root)).toBeNull()
  put('page/assets/world/much.bin', '')
  truncateSync(join(root, 'page/assets/world/much.bin'), MOST)
  expect(tooLarge(root)).toMatch('more than the 300 MB we allow')
})

const licence = (name) => readFileSync(join(REPOSITORY, name), 'utf8')

it('gives the words every source asks for, with its licence, in LICENSE-MAPS.md, and the other licences point there', () => {
  const maps = licence('LICENSE-MAPS.md')
  const { sources } = readLock()
  for (const [id, { wording, licence: name, terms }] of Object.entries(sources)) {
    expect(maps, id).toContain(wording)
    expect(maps, id).toContain(name)
    expect(maps, id).toContain(terms)
  }
  expect(maps).toContain(NO_BACKING)
  expect(licence('LICENSE-MODELS.md')).toContain('Copyright Scottish Government and SEPA (2014). Licensed under the') // for what was measured from it
  for (const other of ['LICENSE.md', 'LICENSE-ASSETS.md', 'LICENSE-MODELS.md']) expect(licence(other), other).toContain('(LICENSE-MAPS.md)')
})
