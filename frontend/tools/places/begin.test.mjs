import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { frontend } from '../serve.mjs'
import { begin } from './begin.mjs'
import { isInside, isPlain } from './names.mjs'
import { amiss } from './tripwire.mjs'

const sites = [{ id: 'town' }, { id: 'house', home: true }]
let into
beforeEach(() => { into = mkdtempSync(join(tmpdir(), 'tgw-begin-')) })
afterEach(() => rmSync(into, { recursive: true, force: true }))

it('makes a folder that passes its own checks, and never writes over one', () => {
  const to = begin('town', { sites, into })
  expect(readdirSync(to).sort()).toEqual(['country.ts', 'making.ts', 'measures.ts', 'shown.ts'])
  for (const name of readdirSync(to)) expect(amiss(readFileSync(join(to, name), 'utf8'), (from) => /^\.\.\/(kind|curves)$|^\.\.\/\.\.\/kit\/|^\.\/measures$/.test(from)), name).toEqual([])
  expect(readFileSync(join(to, 'measures.ts'), 'utf8')).toMatch(/^\/\/ What you found out.*\n.*\n/)
  expect(() => begin('town', { sites, into })).toThrow('there already')
  for (const id of ['../town', 'nowhere', undefined]) expect(() => begin(id, { sites, into })).toThrow('Say which place')
})

it('asks for no source and no true measure of a home, and gives it bare ground alone', () => {
  const to = begin('house', { sites, into })
  expect(readdirSync(to).sort()).toEqual(['country.ts', 'making.ts', 'measures.ts', 'shown.ts'])
  const [measures, country] = ['measures.ts', 'country.ts'].map((name) => readFileSync(join(to, name), 'utf8'))
  expect(measures).toMatch(/^\/\/ A home, and so all of it is invented/)
  expect(measures).not.toMatch(/what you found out|say where/i)
  expect(measures).toContain('export const [WEST, EAST')
  expect(country).not.toMatch(/houses|streets|areas|water|sea/)
})

it('takes letters, digits and dashes alone for a name', () => {
  for (const name of ['door', 'top-table', 'view2', 'a-b-3']) expect(isPlain(name), name).toBe(true)
  for (const name of ['', '-a', 'a-', '../x', 'a/b', 'a b', 'a.b', 'é', 'a\n']) expect(isPlain(name), name).toBe(false)
})

it('knows what is in the repository, by any way there', () => {
  const outside = join(into, 'pictures')
  expect([isInside(frontend), isInside(join(frontend, '..')), isInside(join(frontend, 'not/there/yet')), isInside(into), isInside(outside), isInside(join(frontend, '../..'))]).toEqual([true, true, true, false, false, false])
  symlinkSync(frontend, outside)
  expect(isInside(join(outside, 'kept'))).toBe(true)
  mkdirSync(join(into, '..hidden'))
  expect(isInside(join(into, '..hidden'), into)).toBe(true)
})
