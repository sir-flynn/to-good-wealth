import { expect, it } from 'vitest'
import { toEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { siteFaults } from './faults.mjs'
import { gradeNear } from './grade.mjs'
import { homesAbout, withoutHomes } from './homes.mjs'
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
  const found = { ...NOTHING, buildings: [{ ring: ring(5) }, { ring: ring(400) }, { ring: ring(900) }], water: [[ring(20)]], areas: { pool: [ring(30), ring(700)] }, hedges: [ring(1)], trees: [[2, 2]] }
  const left = withoutHomes(found, [[0, 0]])
  expect(left.buildings.map(({ ring: [x] }) => x)).toEqual([900])
  expect([left.water.length, left.areas.pool.length, left.hedges.length, left.trees.length]).toEqual([0, 1, 0, 0])
})

it('leaves out a road that only passes a private home between its corners, and an outline that has the home within it', () => {
  const past = [-900, 10, 900, 10]
  const round = [-900, -900, 900, -900, 900, 900, -900, 900]
  const far = [-900, 600, 900, 600]
  const found = { ...NOTHING, lines: [[6, 0, ...past], [6, 0, ...far]], streams: [[2, ...past], [2, ...far]], coast: [past, far], areas: { village: [round, round.map((value) => value + 2000)] }, water: [[round]], buildings: [{ ring: round }] }
  const left = withoutHomes(found, [[0, 0]])
  expect([left.lines, left.streams, left.coast].map(({ length }) => length)).toEqual([1, 1, 1])
  expect([left.areas.village.length, left.water.length, left.buildings.length]).toEqual([1, 0, 0])
})

it('offers what a map was drawn from, less what stands by, passes or goes round a private home', () => {
  const about = { ...HOME, turn: 0 }
  const thing = (id, line) => ({ id, tags: { landuse: 'residential' }, line: line.map(([x, up]) => toEarth(about, x, up)) })
  const square = (half, x = 0) => [[x - half, -half], [x + half, -half], [x + half, half], [x - half, half], [x - half, -half]]
  const things = [thing('way/beside', [[100, 0], [100, 20]]), thing('way/past', [[-900, 10], [900, 10]]), thing('way/round', square(900)), thing('way/far', square(100, 2000)), { id: 'relation/round', tags: {}, rings: [{ role: 'outer', ring: square(900).map(([x, up]) => toEarth(about, x, up)) }] }]
  const { features, attribution } = offered({ read: '2026-12-30', things }, [HOME])
  expect(features.map(({ id }) => id)).toEqual(['way/far'])
  expect(offered({ things }).features).toHaveLength(5)
  expect(attribution).toContain('OpenStreetMap')
  const spot = offered({ things: [{ id: 'node/1', tags: { natural: 'tree' }, line: [[5, 1]] }, { id: 'way/2', tags: {}, line: [[5, 1], [5, 1.1]] }] }).features.map(({ geometry }) => geometry)
  expect(spot).toEqual([{ type: 'Point', coordinates: [1, 5] }, { type: 'LineString', coordinates: [[1, 5], [1.1, 5]] }])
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
  expect(listFaults({ ...list, sites: [HOME] }).join()).toContain('home-5 has its middle too closely')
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
