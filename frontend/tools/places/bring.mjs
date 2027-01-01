// Brings one place from the branch where it was built, as files and never by a merge, as that would bring every earlier draft along:
//   node tools/places/bring.mjs <id> <branch or commit>
// It takes the folder and the reports, runs nothing of them, and lists what in them breaks a rule of this repository. Mend that before anything is drawn.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseSync } from 'vite'
import { mapLike } from '../../src/world/places/built/homes.ts'
import { frontend } from '../serve.mjs'
import { strays } from '../world/guard.mjs'
import { isPlain } from './names.mjs'
import { tripped } from './tripwire.mjs'

const BUILT = 'frontend/src/world/places/built'
const FILES = ['country.ts', 'making.ts', 'shown.ts']

/** What `country.ts` says there is, by name alone, as nothing that was just brought is run. */
function saidIn(text) {
  const { program } = parseSync('country.ts', text, { lang: 'ts', sourceType: 'module' })
  const said = program.body.flatMap(({ declaration }) => declaration?.declarations ?? []).find(({ id }) => id.name === 'country')?.init
  const object = said?.type === 'ObjectExpression' ? said : said?.expression
  return Object.fromEntries((object?.properties ?? []).map(({ key }) => [key?.name ?? key?.value, true]))
}

/** Names that Windows takes for one: an import finds the wrong file there. */
function twins(names) {
  const bare = (name) => name.toLowerCase().replace(/\.ts$/, '')
  return names.filter((name, i) => names.findIndex((other) => bare(other) === bare(name)) < i).map((name) => `${name}: another file has this name but for its capitals`)
}

/** Every rule that the files of a place break, each in words. */
export function broken(id, names, root = join(frontend, '..')) {
  const folder = `${BUILT}/${id}`
  const own = names.filter((name) => name.startsWith(`${folder}/`))
  const site = JSON.parse(readFileSync(join(root, 'frontend/world/sites.json'), 'utf8')).sites.find((each) => each.id === id)
  const texts = own.map((name) => [name, readFileSync(join(root, name), 'utf8')])
  const country = texts.find(([name]) => name === `${folder}/country.ts`)?.[1]
  return [
    ...(site ? [] : [`${id}: not a place of the game`]),
    ...FILES.filter((name) => !own.includes(`${folder}/${name}`)).map((name) => `${folder}/${name}: missing`),
    ...tripped(join(root, 'frontend')).filter((each) => each.startsWith(`src/world/places/built/${id}/`)).map((each) => `frontend/${each}`),
    ...strays(root, names), ...twins(own),
    ...(site?.home ? [...mapLike(country ? saidIn(country) : {}, []).map((why) => `${folder}: ${why}`), ...texts.flatMap(([name, text]) => mapLike({}, [text]).map((why) => `${name}: ${why}`))] : []),
  ]
}

/** Puts the folder and the reports of a place where they belong, in place of any that were there, and returns their names and what is wrong with them. */
export function bring(id, from, root = join(frontend, '..')) {
  assert(isPlain(id ?? ''), 'Say which place, by its id in world/sites.json')
  assert(from && !from.startsWith('-'), 'Say from which branch or commit')
  const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024 })
  const commit = git('rev-parse', '--verify', `${from}^{commit}`).toString().trim()
  const folder = `${BUILT}/${id}`
  const report = new RegExp(`^design/reports/place-${id}(-\\d+)?\\.md$`)
  const names = git('ls-tree', '-r', '-z', '--name-only', commit, '--', folder, 'design/reports').toString().split('\0').filter((name) => name.startsWith(`${folder}/`) || report.test(name))
  assert(names.some((name) => name.startsWith(folder)), `${from} has no folder for ${id}`)
  rmSync(join(root, folder), { recursive: true, force: true })
  for (const name of names) {
    const path = join(root, name)
    if (!existsSync(dirname(path))) mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, git('cat-file', 'blob', `${commit}:${name}`))
  }
  return { commit, names, wrong: broken(id, names, root) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [id, from] = process.argv.slice(2)
  const { commit, names, wrong } = bring(id, from)
  console.log(`${id}: ${names.length} files from ${commit.slice(0, 8)}`)
  for (const each of wrong) console.error(`  ${each}`)
  if (wrong.length) process.exitCode = 1
}
