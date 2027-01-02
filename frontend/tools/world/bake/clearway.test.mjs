import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { madeUp } from '../../../src/world/places/plain/fixtures.ts'
import { base64 } from '../../../src/world/places/plain/level.ts'
import { TOLD } from '../../../src/world/places/plain/told.ts'
import { picture } from '../fixtures.mjs'
import { packHeights, packMap, packSite } from '../pack.mjs'
import { wayTo } from './clearway.mjs'

const SITE = { id: 'vegas-modest', look: 0, width: 60 }
const SPOT = { lat: 1, lng: 2, turn: 0 }
/** A pack and its two nearest maps, with the ground as high as this says, in metres east of the place and south of it. */
function made(survey, far = survey) {
  const { cx, cz, per, trees } = madeUp({ houses: 0, corners: 4, trees: 0, streets: 0 })
  const h = base64(Int16Array.from(cz.flatMap((z) => cx.map((x) => Math.round(Math.max(-1600, Math.min(1600, survey(x, z))) * per)))))
  const pack = packSite({ id: SITE.id, maps: ['isle-5', 'isle-6'], ...SPOT, layers: { survey: { sources: ['invented'], data: { datum: 0, cx, cz, per, h, trees, buildings: [], water: [] } } } })
  const size = 256
  return [pack, [6, 5].map((level) => {
    const half = level === 6 ? 3125 : 12_500
    const metres = Float32Array.from({ length: size * size }, (_, i) => far((((i % size) + 0.5) / size * 2 - 1) * half, ((Math.floor(i / size) + 0.5) / size * 2 - 1) * half))
    return packMap({ id: `isle-${level}`, detail: 'fine', level, half, ...SPOT, steep: 3, span: 5, sources: ['invented'], pictures: Object.fromEntries(['colour', 'water', 'lights', 'relief'].map((name) => [name, picture(64, 64)])), land: packHeights(metres, [size, size], 1) })
  })]
}

/** So many metres behind whoever arrives at its own door, which faces 300 degrees: on that side it is what this says, and flat elsewhere. */
const behind = (up) => (x, z) => up((x * Math.sin(300 * Math.PI / 180) - z * Math.cos(300 * Math.PI / 180)) * -1)
/** One that the camera climbs over, and one that stands too close behind the door for that. */
const [hill, cliff] = [90, 42].map((from) => behind((away) => Math.max(0, away - from) * 60))

it('knows from a finished pack whether whoever arrives at the door of the built place comes in through a hill', { timeout: 60_000 }, async () => {
  for (const land of [() => 0, hill]) expect(await wayTo(SITE, ...made(land))).toMatchObject({ hill: 0, built: 0, home: 0 })
  const shut = await wayTo(SITE, ...made(cliff))
  expect(shut.hill).toBeGreaterThan(10)
  // what counts is where the built place has its door, and not the way that the list has it look
  expect(await wayTo({ ...SITE, look: 90 }, ...made(cliff))).toEqual(shut)
  expect((await wayTo(SITE, ...made((x, z) => cliff(-x, -z)))).hill).toBe(0) // a cliff behind the house
})

it('knows whether somebody who has turned right round there can go home again without going through a hill', { timeout: 60_000 }, async () => {
  // behind the house, so that whoever arrives never comes near it
  const { hill, home } = await wayTo(SITE, ...made((x, z) => cliff(-x, -z)))
  expect({ hill, home }).toEqual({ hill: 0, home: 0 })
})

it('asks the maps about the hills further off, as the page does', { timeout: 60_000 }, async () => {
  // further off than the survey tells of, so that only the maps know
  const ridge = (x, z) => (Math.hypot(x, z) > 1100 ? 6000 : 0)
  const [flat, high] = [await wayTo(SITE, ...made(() => 0)), await wayTo(SITE, ...made(() => 0, ridge))]
  expect(high.hill).toBe(0)
  expect(high.steep).toBeGreaterThan(flat.steep + 10)
})

it('tells the same outside of a test, where the baker runs', { timeout: 60_000 }, () => {
  const folder = mkdtempSync(join(tmpdir(), 'tgw-way-'))
  try {
    const [pack, maps] = made(cliff)
    const names = [pack, ...maps].map((file, i) => { const name = join(folder, `${i}.bin`); writeFileSync(name, file); return name })
    const ask = `import { readFileSync } from 'node:fs'
      const { wayTo } = await import(${JSON.stringify(new URL('./clearway.mjs', import.meta.url).href)})
      const [pack, ...maps] = ${JSON.stringify(names)}.map((name) => readFileSync(name))
      const { hill } = await wayTo({ id: 'vegas-modest', look: 0, width: 60 }, pack, maps)
      // every other can be brought there as well, whatever its files say and fetch
      for (const id of ${JSON.stringify(Object.keys(TOLD))}) for (const name of ['making', 'shown']) await import(new URL(\`\${id}/\${name}.ts\`, ${JSON.stringify(new URL('../../../src/world/places/built/', import.meta.url).href)}).href)
      console.log(hill > 10)`
    expect(execFileSync(process.execPath, ['--input-type=module', '-e', ask], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).toBe('true\n')
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
