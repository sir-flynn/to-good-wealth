import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { bring } from './bring.mjs'

const BUILT = 'frontend/src/world/places/built'
let root
const git = (...args) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).trim()
const put = (name, text) => {
  mkdirSync(dirname(join(root, name)), { recursive: true })
  writeFileSync(join(root, name), text)
}
/** A branch with these files in the folder of a place, left again for the one that it came from. */
function branch(name, id, files, others = {}) {
  git('checkout', '-qb', name)
  for (const [file, text] of Object.entries(files)) put(`${BUILT}/${id}/${file}`, text)
  for (const [file, text] of Object.entries(others)) put(file, text)
  git('add', '-A')
  git('commit', '-qm', 'x')
  git('checkout', '-q', 'table')
}
const whole = { 'country.ts': "import type { Country } from '../kind'\n\nexport const country: Country = { colour: '#8a7a55' }\n", 'making.ts': 'export const made = {}\n', 'shown.ts': 'export const shown = {}\n' }

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'tgw-bring-'))
  git('init', '-q', '-b', 'table')
  put('frontend/world/sites.json', JSON.stringify({ sites: [{ id: 'cove' }, { id: 'house', home: true }] }))
  put(`${BUILT}/kind.ts`, '')
  git('add', '-A')
  git('commit', '-qm', 'x')
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

it('takes the folder and the reports of one place, and nothing else of its branch', () => {
  branch('place', 'cove', whole, { 'design/reports/place-cove.md': 'one', 'design/reports/place-cove-2.md': 'two', 'design/reports/place-cove-hotel.md': 'of another', 'docs/RULES.md': 'changed' })
  put(`${BUILT}/cove/old.ts`, 'of an earlier draft')
  const { names, wrong, commit } = bring('cove', 'place', root)
  expect(names.sort()).toEqual(['design/reports/place-cove-2.md', 'design/reports/place-cove.md', ...Object.keys(whole).map((name) => `${BUILT}/cove/${name}`)])
  expect(wrong).toEqual([])
  expect(commit).toBe(git('rev-parse', 'place'))
  expect(readFileSync(join(root, `${BUILT}/cove/country.ts`), 'utf8')).toBe(whole['country.ts'])
  expect(['docs/RULES.md', `${BUILT}/cove/old.ts`, 'design/reports/place-cove-hotel.md'].filter((name) => existsSync(join(root, name)))).toEqual([])
  expect(git('log', '--oneline').split('\n')).toHaveLength(1)
})

it('says what breaks a rule, and runs none of it', () => {
  const { 'shown.ts': _, ...some } = whole
  branch('place', 'cove', { ...some, 'making.ts': "throw new Error('run')\nfunction window() {}\n", 'Sheet.ts': '', 'sheet.ts': '', 'rings.ts': `export const at = [${Array.from({ length: 30 }, (_, i) => `[${i * 7}, ${i * i}]`)}]\n`, 'notes.md': '' })
  const { wrong } = bring('cove', 'place', root)
  const of = (name) => wrong.filter((each) => each.startsWith(`${BUILT}/cove/${name}: `)).map((each) => each.split(': ')[1])
  expect(of('shown.ts')).toEqual(['missing'])
  expect(of('making.ts')).toEqual(['uses window'])
  expect(of('sheet.ts')).toEqual(['another file has this name but for its capitals'])
  expect(of('rings.ts')).toEqual([expect.stringMatching(/outlines/)])
  expect(of('notes.md')).toEqual(['not a .ts file'])
  expect(wrong).toHaveLength(5)
})

it('asks more of a home', () => {
  const files = { ...whole, 'country.ts': 'export const country = { colour: "#8a7a55", sea: { y: 0, edge: [] } } satisfies object\n', 'measures.ts': 'export const TURN = 6.28318\n' }
  branch('one', 'house', files)
  branch('two', 'cove', files)
  expect(bring('house', 'one', root).wrong).toEqual([`${BUILT}/house: country.ts has sea`, `${BUILT}/house/measures.ts: it has a number with four decimals or more: 6.28318`])
  expect(bring('cove', 'two', root).wrong).toEqual([])
})

it('does nothing for a place or a branch that is not there', () => {
  branch('place', 'cove', whole)
  branch('other', 'nowhere', whole)
  put(`${BUILT}/house/making.ts`, 'kept')
  expect(() => bring('house', 'place', root)).toThrow('no folder for house')
  expect(existsSync(join(root, `${BUILT}/house/making.ts`))).toBe(true)
  for (const [id, from] of [['../cove', 'place'], [undefined, 'place'], ['cove', undefined], ['cove', '--all'], ['cove', 'gone']]) expect(() => bring(id, from, root)).toThrow()
  expect(bring('nowhere', 'other', root).wrong).toEqual(['nowhere: not a place of the game'])
})
