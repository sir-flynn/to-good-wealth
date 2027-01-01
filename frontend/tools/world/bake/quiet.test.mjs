import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { toEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { quietShare } from './estates.mjs'
import { gradeNear } from './grade.mjs'
import { HUSH, clearOf, homesAbout } from './homes.mjs'
import { LEVELS } from './levels.mjs'
import { readSites } from './list.mjs'
import { AWAY, QUIET, awayFaults, builtAbout, checkHomes, quietRound } from './quiet.mjs'

const work = mkdtempSync(join(tmpdir(), 'tgw-quiet-'))
afterAll(() => rmSync(work, { recursive: true, force: true }))

const SITE = { id: 'home', lat: 1.23, lng: 2.35, home: true }
const from = (x, up) => { // metres from where the list has the home
  const [lat, lng] = toEarth({ ...SITE, turn: 0 }, x, up)
  return { lat, lng }
}
const HOME = from(1200, 900)
const MAPS = [{ id: 'home-5', level: 5, half: 12_500, lat: 1.23, lng: 2.35, turn: 0 }]
const save = (what) => {
  const path = join(work, 'homes.json')
  writeFileSync(path, typeof what === 'string' ? what : JSON.stringify(what))
  return path
}

it('wants the spot on the list a good way from the home, and the home well inside the quiet ground', () => {
  expect(awayFaults(SITE, HOME)).toEqual([])
  expect(awayFaults(SITE, from(700, 700)).join()).toContain('too near')
  expect([from(1095, 0), from(0, -1105)].map((home) => awayFaults(SITE, home).length)).toEqual([1, 0])
  expect(awayFaults(SITE, from(2000, 1600)).join()).toContain('so far from')
  for (const lacking of [undefined, {}, { lat: 1 }]) expect(awayFaults(SITE, lacking).join()).toContain('not in the private file')
})

it('draws nothing within 500 metres of the home, wherever it may be', () => {
  const quiet = quietRound([SITE, { id: 'inn', lat: 5, lng: 5 }, { ...SITE, id: 'manor', estate: [{}] }])
  expect(quiet).toEqual([{ lat: 1.23, lng: 2.35, metres: QUIET }])
  const { clear } = clearOf(quiet)
  for (let turn = 0; turn < 6.28; turn += 0.3) for (const far of [AWAY.most - HUSH, AWAY.most + HUSH - 5]) expect(clear(...Object.values(from(far * Math.cos(turn), far * Math.sin(turn))))).toBe(false)
  expect(clear(...Object.values(from(QUIET + 5, 0)))).toBe(true)
})

it('lets the lamps and the woods come back little by little round the quiet ground', () => {
  const size = 256
  const { half } = LEVELS[5]
  const homes = homesAbout({ ...SITE, turn: 0 }, quietRound([SITE]))
  const plain = { level: 5, half, colour: new Uint8Array(size * size * 3).fill(110), height: new Float32Array(size * size).fill(50), up: { colour: () => 0.1, water: () => 0, lamp: () => 0.5 }, size, homes }
  const row = (list) => Array.from(list.subarray((size / 2) * size + size / 2, (size / 2 + 1) * size)) // from the middle to the edge
  const steps = (list) => Math.max(...list.slice(1).map((value, i) => Math.abs(value - list[i])))
  const lamp = row(gradeNear({ ...plain, cover: new Uint8Array(size * size).fill(KIND.built) }).lamp)
  expect(steps(lamp)).toBeLessThan((lamp.at(-1) - lamp[0]) / 5)
  // a wood with glades in it, which are evened out near the middle and as they are at the edge
  const trees = Float32Array.from({ length: size * size }, (_, i) => (i % size % 16 < 8 ? 1 : 0))
  const woods = row(Float32Array.from(quietShare(trees, { size, half, homes }), (share, i) => (share < 0 ? trees[i] : share)))
  const [inner, outer] = [woods.slice(0, 28), woods.slice(-60)]
  expect(steps(inner)).toBe(0)
  expect(steps(outer)).toBe(1)
  expect(steps(woods.slice(28, 34))).toBeLessThan(0.3)
})

/** What somebody can do who has the maps, the list and this code: strike out all that lies near a lit dot, and all that the rules forbid. */
it('leaves many square kilometres to whoever works back from the lamps, the list and these rules', () => {
  const size = 256
  const { half } = LEVELS[5]
  const step = (2 * half) / size
  const plain = { level: 5, half, colour: new Uint8Array(size * size * 3).fill(110), height: new Float32Array(size * size).fill(50), cover: new Uint8Array(size * size).fill(KIND.built), up: { colour: () => 0.1, water: () => 0, lamp: () => 0.5 }, size }
  const { lamp } = gradeNear({ ...plain, homes: homesAbout({ ...SITE, turn: 0 }, quietRound([SITE])) })
  const lit = []
  const left = []
  const at = (i) => [((i % size) + 0.5) * step - half, half - (Math.floor(i / size) + 0.5) * step]
  for (let i = 0; i < lamp.length; i++) if (lamp[i] > lamp[(size / 2) * (size + 1)] * 1.05) lit.push(at(i))
  const near = lit.filter(([x, up]) => Math.hypot(x, up) < QUIET * 1.15)
  for (let i = 0; i < lamp.length; i++) {
    const [x, up] = at(i)
    if (Math.hypot(x, up) < QUIET && !awayFaults(SITE, from(x, up)).length && !near.some(([a, b]) => Math.hypot(a - x, b - up) < HUSH)) left.push([x, up])
  }
  expect(near.length).toBeGreaterThan(100)
  expect((left.length * step * step) / 1e6).toBeGreaterThan(12)
  // and the middle of what is left is no better a guess than the list itself, which is 1.1 kilometres off at the least
  const middle = [0, 1].map((k) => left.reduce((sum, spot) => sum + spot[k], 0) / left.length)
  expect(awayFaults(SITE, from(...middle)).join()).toContain('too near')
})

it('says so where there is little built ground about a home, and stops nothing', () => {
  const size = 512
  const step = (2 * MAPS[0].half) / size
  /** Built ground as wide as this on every side of a spot east of the middle. */
  const cover = (wide, east) => Uint8Array.from({ length: size * size }, (_, i) => (Math.abs((i % size - size / 2) * step - east) < wide && Math.abs((Math.floor(i / size) - size / 2) * step) < wide ? KIND.built : KIND.trees))
  expect(builtAbout(SITE, MAPS[0], new Uint8Array(size * size).fill(KIND.built))).toBeCloseTo(Math.PI * ((AWAY.most / 1000) ** 2 - (AWAY.least / 1000) ** 2), 0)
  expect(builtAbout(SITE, MAPS[0], cover(700, 0))).toBe(0) // too near to be where the home is
  const some = builtAbout(SITE, MAPS[0], cover(300, 1800))
  expect(some).toBeCloseTo(0.36, 1)
  const said = []
  const list = { sites: [SITE], maps: MAPS, say: (words) => said.push(words) }
  const path = save({ home: { home: HOME } })
  for (const built of [() => 8, () => null, undefined]) checkHomes(path, { ...list, built })
  expect(said).toEqual([])
  checkHomes(path, { ...list, built: () => some })
  expect(said).toEqual([expect.stringContaining('little built ground about the spot of home')])
  expect(said.join()).not.toMatch(/\d/)
})

it('tells nothing of a private home that the list does not', () => {
  const { sites } = readSites()
  const spots = new Set(sites.map(({ lat, lng }) => `${lat} ${lng}`))
  const quiet = quietRound(sites)
  expect(quiet).toHaveLength(4)
  for (const { lat, lng, metres } of quiet) expect([spots.has(`${lat} ${lng}`), metres]).toEqual([true, QUIET])
})

it('holds the list, the maps and the other places against the private file, and says nothing of what is in it', () => {
  const list = { sites: [SITE, { id: 'inn', lat: 5, lng: 5 }], maps: MAPS }
  expect(() => checkHomes(undefined, list)).toThrow('about home: name the private file')
  expect(() => checkHomes(undefined, { ...list, maps: [{ ...MAPS[0], lat: 5 }, { ...MAPS[0], level: 2, half: 800_000 }] })).not.toThrow()
  const good = { home: { home: HOME } }
  expect(() => checkHomes(save(good), list)).not.toThrow()
  expect(() => checkHomes(join(work, 'nowhere.json'), list)).toThrow('not where you say')
  expect(() => checkHomes(save({ inn: good.home }), list)).toThrow('home is not in the private file')
  expect(() => checkHomes(save(good), { ...list, maps: [{ ...MAPS[0], ...from(1000, 300) }] })).toThrow('home-5 has its middle too near where home really is')
  expect(() => checkHomes(save(good), { ...list, sites: [SITE, { id: 'inn', ...from(1200, 800) }] })).toThrow('inn is beside where home really is')
  for (const text of ['1.2345, 2.3456', JSON.stringify({ home: { home: from(100, 0) } })]) {
    let said
    try {
      checkHomes(save(text), list)
    } catch (error) {
      said = error.message
    }
    expect(said).toMatch(/cannot be read|too near/)
    expect(said).not.toMatch(/\d\.\d/)
  }
})
