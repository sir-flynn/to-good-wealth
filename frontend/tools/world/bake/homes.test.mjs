import { expect, it } from 'vitest'
import { toEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { siteFaults } from './faults.mjs'
import { gradeNear } from './grade.mjs'
import { checkExtract, extractFile } from '../extract.mjs'
import { clearOf, homesAbout, withoutHomes } from './homes.mjs'
import { listFaults, pins, readSites } from './list.mjs'
import { offered } from './osm.mjs'

const HOME = { id: 'home', grade: 'plot', lat: 1.235, lng: 2.346, look: 0, width: 60, home: true, on: 'home-6' }
const ring = (x) => [x, 0, x + 10, 0, x + 10, 10]
const NOTHING = { buildings: [], water: [], areas: {}, lines: [], streams: [], hedges: [], trees: [], coast: [] }

it('says no more of a private home than about where it is, and nothing by its width', () => {
  expect(siteFaults(HOME)).toEqual([])
  expect(siteFaults({ ...HOME, lat: 1.23456 }).join()).toContain('more closely')
  expect(siteFaults({ ...HOME, near: { id: 'way/1' } }).join()).toContain('tells its near')
  expect(siteFaults({ ...HOME, name: 'Dunroamin', extract: 'europe/monaco' }).join()).toContain('tells its name and its extract')
  expect(siteFaults({ ...HOME, width: 68 }).join()).toContain('width')
})

it('draws nothing near a private home, its neighbours included', () => {
  const found = { ...NOTHING, buildings: [{ ring: ring(5) }, { ring: ring(400) }, { ring: ring(900) }], water: [[ring(20)]], areas: { pool: [[ring(30)], [ring(700)]] }, hedges: [ring(1)], trees: [[2, 2]] }
  const left = withoutHomes(found, [[0, 0]])
  expect(left.buildings.map(({ ring: [x] }) => x)).toEqual([900])
  expect([left.water.length, left.areas.pool.length, left.hedges.length, left.trees.length]).toEqual([0, 1, 0, 0])
})

it('leaves out a road that only passes a private home between its corners, and an outline that has the home within it', () => {
  const past = [-900, 10, 900, 10]
  const round = [-900, -900, 900, -900, 900, 900, -900, 900]
  const far = [-900, 600, 900, 600]
  const found = { ...NOTHING, lines: [[6, 0, ...past], [6, 0, ...far]], streams: [[2, ...past], [2, ...far]], coast: [past, far], areas: { village: [[round], [round.map((value) => value + 2000)]], wood: [[round.map((value) => value * 3), round]] }, water: [[round]], buildings: [{ ring: round }] }
  const left = withoutHomes(found, [[0, 0]])
  expect([left.lines, left.streams, left.coast].map(({ length }) => length)).toEqual([1, 1, 1])
  expect([left.areas.village.length, left.areas.wood.length, left.water.length, left.buildings.length]).toEqual([1, 0, 0, 0]) // the home is in the clearing of that wood
})

it('offers what a map was drawn from, less what stands by, passes or goes round a private home', () => {
  const about = { ...HOME, turn: 0 }
  const thing = (id, line) => ({ id, tags: { landuse: 'residential' }, line: line.map(([x, up]) => toEarth(about, x, up)) })
  const square = (half, x = 0) => [[x - half, -half], [x + half, -half], [x + half, half], [x - half, half], [x - half, -half]]
  const things = [thing('way/1', [[100, 0], [100, 20]]), thing('way/2', [[-900, 10], [900, 10]]), thing('way/3', square(900)), thing('way/4', square(100, 2000)), { id: 'relation/5', tags: {}, rings: [{ role: 'outer', ring: square(900).map(([x, up]) => toEarth(about, x, up)) }] }]
  const file = extractFile('isle', offered({ read: '2026-12-30', things }), ['isle-6'], clearOf([HOME]))
  const told = JSON.parse(file.bytes)
  expect(told.elements.map(({ type, id }) => `${type}/${id}`)).toEqual(['way/4'])
  expect(told).toMatchObject({ taken: ['2026-12-30'], leftOut: true, licence: 'Open Database Licence 1.0' })
  expect(told.changes).toMatch(/no names.*left out/)
  expect(() => checkExtract(file)).not.toThrow()
  const whole = JSON.parse(extractFile('isle', offered({ things }), ['isle-6'], clearOf([])).bytes)
  expect([whole.elements.length, whole.leftOut]).toEqual([5, undefined])
})

it('offers what it drew from in the form that OpenStreetMap gives it', () => {
  const { elements } = offered({ things: [{ id: 'node/1', tags: { natural: 'tree' }, line: [[5, 1]] }, { id: 'way/2', tags: {}, line: [[5, 1], [5, 1.1]] }, { id: 'relation/3', tags: { natural: 'wood' }, rings: [{ role: 'outer', ring: [[5, 1], [6, 1]] }] }, { id: 'relation/4', tags: {}, rings: [] }] })
  expect(elements).toEqual([
    { type: 'node', id: 1, tags: { natural: 'tree' }, lat: 5, lon: 1 },
    { type: 'way', id: 2, tags: {}, geometry: [{ lat: 5, lon: 1 }, { lat: 5, lon: 1.1 }] },
    { type: 'relation', id: 3, tags: { natural: 'wood' }, members: [{ type: 'way', role: 'outer', geometry: [{ lat: 5, lon: 1 }, { lat: 6, lon: 1 }] }] },
  ])
})

it('lights no lamp for a building near a private home', () => {
  const size = 64
  const bare = { level: 6, half: 3125, colour: new Uint8Array(size * size * 3).fill(110), height: new Float32Array(size * size).fill(50), cover: new Uint8Array(size * size).fill(KIND.built), up: { colour: () => 0.1, water: () => 0, lamp: () => 0.5 }, size }
  const [lit, quiet] = [gradeNear(bare), gradeNear({ ...bare, homes: homesAbout({ ...HOME, turn: 0 }, [HOME]) })].map(({ lamp }) => lamp)
  const [middle, edge] = [32 * size + 32, 32 * size + 4]
  expect(quiet[middle]).toBeLessThan(lit[middle] / 3)
  expect(quiet[edge]).toBe(lit[edge])
})

it('gives the middle of a map no more closely than the home that it is about', () => {
  const list = { sites: [], maps: [{ id: 'home-5', level: 5, lat: 1.23512, lng: 2.346 }] }
  for (const home of [HOME, { ...HOME, estate: [{ lat: 1.235, lng: 2.346, metres: 1000 }] }]) expect(listFaults({ ...list, sites: [home] }).join()).toContain('home-5 has its middle too closely')
})

it('has the pin of every private home on the small globe where the home stands', () => {
  expect(listFaults({ sites: [HOME], maps: [] }, { known: [{ id: 'home', lat: 1.25, lng: 2.35 }] }).join()).toContain('home is not where the small globe has its pin')
  expect(listFaults({ sites: [HOME], maps: [] }, { known: [{ id: 'home', lat: 1.24, lng: 2.35 }] }).join()).not.toContain('pin')
  expect(listFaults(readSites())).toEqual([])
})

it('makes no nearest map where a private home may be that nobody has settled', () => {
  const known = [{ id: 'manor', lat: 1.2, lng: 2.3 }]
  const near = { sites: [], unsettled: ['manor'], maps: [{ id: 'inn-6', level: 6, lat: 1.25, lng: 2.3 }] }
  expect(listFaults(near, { known }).join()).toContain('inn-6 may show manor')
  expect(listFaults({ ...near, maps: [{ ...near.maps[0], lat: 1.5 }] }, { known })).toEqual([])
  expect(listFaults(near, { known: [] }).join()).toContain('does not know it')
})

it('knows each of the five private homes for one, settled or not', () => {
  const { sites, unsettled } = readSites()
  const homes = [...unsettled, ...sites.filter(({ home }) => home).map(({ id }) => id)]
  expect(homes.sort()).toEqual(['grandvenor-house', 'invisible-house', 'queensdown-house', 'starbonne', 'vegas-modest'])
  expect(homes.every((id) => pins().some((pin) => pin.id === id))).toBe(true)
})
