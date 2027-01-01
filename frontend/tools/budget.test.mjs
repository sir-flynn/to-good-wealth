import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { MAKERS, PARTS, weigh, weighMakers, weighPlaces } from './budget.mjs'

const KB = 1024
const [board, world, towns, finish, table] = PARTS
const page = PARTS.at(-1)
let folder
let manifest

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'tgw-budget-'))
  manifest = { 'index.html': { file: 'assets/page.js', isEntry: true } }
  write('assets/page.js', 5)
  part(board, { size: 400, css: ['assets/board.css'], assets: ['assets/worker.js', 'assets/stone.webp'] })
  write('assets/board.css', 10)
  write('assets/worker.js', 20)
  write('assets/stone.webp', 900) // pictures have limits of their own
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

function put(name, content) {
  const at = join(folder, name)
  mkdirSync(dirname(at), { recursive: true })
  writeFileSync(at, content)
}
/** Random, so that it does not get smaller when squeezed. */
const write = (name, size) => put(name, randomBytes(size * KB))

function part(of, { size, ...rest }) {
  const [from] = [of.from].flat()
  const file = `assets/${from.replaceAll(/\W/g, '-')}.js`
  put(from, '')
  write(file, size)
  manifest[from] = { file, isDynamicEntry: true, imports: ['index.html'], ...rest }
}
const look = () => {
  put('.vite/manifest.json', JSON.stringify(manifest))
  return weigh(folder, PARTS, folder)
}
const problems = () => look().filter(({ problem }) => problem).map(({ name, problem }) => `${name}: ${problem}`)

it('counts the code, styles and workers that come with the board, and not what the page already had', () => {
  const [{ bytes, problem }] = look()
  expect(Math.round(bytes / KB)).toBe(430)
  expect(problem).toBeNull()
})

it('fails when a file is made too large', () => {
  write('assets/worker.js', 100)
  expect(problems()).toEqual([expect.stringMatching(/^The board: \d+\.\d KB over the limit$/)])
})

it('counts code that the board shares with other parts', () => {
  write('assets/shared.js', 80)
  manifest['_shared.js'] = { file: 'assets/shared.js' }
  manifest[board.from].imports.push('_shared.js')
  expect(problems()).toHaveLength(1)
})

it('holds the world and the towns to limits of their own', () => {
  part(world, { size: 129, imports: [board.from] })
  part(towns, { size: 89 })
  expect(problems()).toEqual([])
  part(world, { size: 135 })
  part(towns, { size: 95 })
  expect(problems()).toEqual([expect.stringMatching(/^The world: .* over/), expect.stringMatching(/^The towns: .* over/)])
})

it('counts what happens in the towns with the towns', () => {
  const [first, second] = towns.from
  part({ from: first }, { size: 60, assets: ['assets/worker.js'] }) // which the board has already
  part({ from: second }, { size: 25 })
  expect(problems()).toEqual([])
  part({ from: second }, { size: 35 })
  expect(problems()).toEqual([expect.stringMatching(/^The towns: .* over/)])
})

it('fails when the world is no longer a download of its own', () => {
  put(world.from[0], '')
  expect(problems()).toEqual([`The world: ${world.from[0]} is not a download of its own, so it comes with something else`])
  part(world, { size: 80 })
  put(world.from[1], '') // nor the way through the globe
  expect(problems()).toEqual([`The world: ${world.from[1]} is not a download of its own, so it comes with something else`])
})

it('says nothing about a part that has not been made', () => {
  expect(look().map(({ name }) => name)).toEqual(['The board', 'The first page'])
})

it('holds the finish of the pictures to a limit of its own, with what smooths the edges', () => {
  const [passes, smoother] = finish.from
  part({ from: passes }, { size: 25 })
  part({ from: smoother }, { size: 25 })
  expect(problems()).toEqual([])
  part({ from: smoother }, { size: 30 })
  expect(problems()).toEqual([expect.stringMatching(/^The finish .* over/)])
})

it('holds what is drawn over the board to a limit of its own, without what the board has already', () => {
  write('assets/shared.js', 30)
  manifest['_shared.js'] = { file: 'assets/shared.js' }
  manifest[board.from].imports.push('_shared.js')
  part(table, { size: 145, imports: ['index.html', '_shared.js'] })
  expect(problems()).toEqual([])
  part(table, { size: 150 })
  expect(problems()).toEqual([expect.stringMatching(/^The table: .* over/)])
})

it('weighs the first page whole, with its styles and what it imports', () => {
  write('assets/page.css', 20)
  write('assets/react.js', 60)
  manifest['_react.js'] = { file: 'assets/react.js' }
  Object.assign(manifest[page.from], { css: ['assets/page.css'], imports: ['_react.js'], dynamicImports: [board.from] })
  const { bytes, problem } = look().at(-1)
  expect(Math.round(bytes / KB)).toBe(85)
  expect(problem).toBeNull()
  write('assets/react.js', 115)
  expect(problems()).toEqual([expect.stringMatching(/^The first page: .* over/)])
})

/** The folder of a place, and what a build makes of it. */
function place(id, { size, page = 1, imports = [], built = true }) {
  manifest['_worker_assets/worker.js'] ??= { src: 'src/world/places/load/placeWorker.ts', file: 'assets/worker.js', isWorker: true }
  for (const name of ['making', 'shown']) put(`src/world/places/built/${id}/${name}.ts`, '')
  if (!built) return
  write(`assets/making-${id}.js`, size)
  write(`assets/shown-${id}.js`, page)
  manifest[`_worker_assets/making-${id}.js`] = { src: `src/world/places/built/${id}/making.ts`, file: `assets/making-${id}.js`, isWorker: true, imports: ['_worker_assets/worker.js', ...imports] }
  manifest[`src/world/places/built/${id}/shown.ts`] = { file: `assets/shown-${id}.js`, isDynamicEntry: true, imports: ['index.html'] }
}
const places = () => {
  put('.vite/manifest.json', JSON.stringify(manifest))
  return weighPlaces(folder, undefined, folder)
}

it('weighs all that is fetched for the heaviest place, but not what its worker has already, and names it', () => {
  expect(places()).toEqual([])
  write('assets/kit.js', 30)
  write('assets/trees.js', 15)
  manifest['_worker_assets/worker.js'] = { src: 'src/world/places/load/placeWorker.ts', file: 'assets/worker.js', isWorker: true, imports: ['_worker_assets/kit.js'] }
  manifest['_worker_assets/kit.js'] = { file: 'assets/kit.js', isWorker: true }
  manifest['_worker_assets/trees.js'] = { file: 'assets/trees.js', isWorker: true, imports: ['_worker_assets/kit.js'] }
  place('cove', { size: 20, page: 3 })
  place('hill', { size: 18, imports: ['_worker_assets/trees.js'] })
  const [page, made] = places()
  expect([page.name, Math.round(page.bytes / KB), page.problem]).toEqual([expect.stringMatching(/the heaviest of 2 is cove/), 3, null])
  expect([made.name, Math.round(made.bytes / KB), made.problem]).toEqual([expect.stringMatching(/the heaviest of 2 is hill/), 33, null])
  write('assets/trees.js', 25)
  expect(places()[1].problem).toMatch(/^3\.\d KB over the limit$/)
})

it('counts what a worker imports with whatever brings the worker', () => {
  write('assets/maker.js', 10)
  write('assets/kit.js', 40)
  write('assets/later.js', 40)
  manifest['_worker_assets/maker.js'] = { file: 'assets/maker.js', isWorker: true, imports: ['_worker_assets/kit.js'], dynamicImports: ['_worker_assets/later.js'] }
  for (const name of ['kit', 'later']) manifest[`_worker_assets/${name}.js`] = { file: `assets/${name}.js`, isWorker: true }
  part(world, { size: 20 })
  part({ from: world.from[1] }, { size: 1 })
  const before = look().find(({ name }) => name === 'The world').bytes
  manifest[world.from[0]].assets = ['assets/maker.js']
  expect(Math.round((look().find(({ name }) => name === 'The world').bytes - before) / KB)).toBe(50)
})

it('fails when it cannot find what a folder was built into', () => {
  place('cove', { size: 20 })
  place('hill', { built: false })
  expect(places().map(({ problem }) => problem)).toEqual(['nothing of it was found for hill', 'nothing of it was found for hill'])
})

it('counts what the worker fetches by itself before it makes a place, each on a line of its own', () => {
  const made = () => {
    put('.vite/manifest.json', JSON.stringify(manifest))
    return weighMakers(folder, undefined, folder)
  }
  expect(made()).toEqual([]) // none is there
  const [land, hotel] = MAKERS
  manifest['_worker_assets/worker.js'] = { src: 'src/world/places/load/placeWorker.ts', file: 'assets/worker.js', isWorker: true, imports: ['_worker_assets/kit.js'] }
  for (const [name, size, imports = []] of [['kit', 30], ['trees', 12], ['land', 20, ['_worker_assets/kit.js', '_worker_assets/trees.js']]]) {
    write(`assets/${name}.js`, size)
    manifest[`_worker_assets/${name}.js`] = { file: `assets/${name}.js`, isWorker: true, imports }
  }
  manifest['_worker_assets/land.js'].src = land.file
  for (const { file } of MAKERS) put(file, '')
  const [first, second] = made()
  expect([first.name, Math.round(first.bytes / KB), first.problem]).toEqual([land.name, 32, null])
  expect([second.name, second.problem]).toEqual([hotel.name, 'it was not found'])
  write('assets/trees.js', 20)
  expect(made()[0].problem).toMatch(/^\d\.\d KB over the limit$/)
  expect(weighPlaces(folder, undefined, folder)).toEqual([])
})
