import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { PARTS, weigh } from './budget.mjs'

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
  part(world, { size: 119, imports: [board.from] })
  part(towns, { size: 89 })
  expect(problems()).toEqual([])
  part(world, { size: 125 })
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
  part(table, { size: 140, imports: ['index.html', '_shared.js'] })
  expect(problems()).toEqual([])
  part(table, { size: 145 })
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
