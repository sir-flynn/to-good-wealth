import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { SKETCHES, make } from './plans/all.ts'

const PLANS = new URL('../../src/scene/town/plans/', import.meta.url)

// The check for map data lets these files by, because this shows that all of them are our own invention.
it('keeps no ground plan but those the sketches make', () => {
  expect(readdirSync(PLANS).filter((name) => name.endsWith('.json')).sort()).toEqual(Object.keys(SKETCHES).map((id) => `${id}.json`).sort())
})

it.each(Object.keys(SKETCHES))('makes %s from its sketch exactly as it is kept, with nothing wrong in it', (id) => {
  const { json, problems } = make(id)
  expect(problems).toEqual([])
  expect(`${json}\n` === readFileSync(new URL(`${id}.json`, PLANS), 'utf8').replaceAll('\r\n', '\n'), 'run node tools/towns/make.mjs').toBe(true)
}, 60_000)
