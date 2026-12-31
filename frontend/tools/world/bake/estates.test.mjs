import { expect, it } from 'vitest'
import { toEarth } from '../../../src/world/maps/where.ts'
import { extractFile } from '../extract.mjs'
import { KIND } from './cover.mjs'
import { APART, inEstate, plantTrees, plotFaults, withoutHouses } from './estates.mjs'
import { siteFaults } from './faults.mjs'
import { gradeNear } from './grade.mjs'
import { clearOf, isBare } from './homes.mjs'
import { readSites } from './list.mjs'
import { offered } from './osm.mjs'
import { planMaps } from './plan.mjs'

const MIDDLE = { lat: 1.23, lng: 2.34 }
const MANOR = { id: 'manor', grade: 'plot', ...MIDDLE, look: 0, width: 60, home: true, extract: 'europe/monaco', estate: [{ ...MIDDLE, metres: 1000 }], on: 'manor-6' }
const at = ([x, up]) => toEarth({ ...MIDDLE, turn: 0 }, x, up)
const square = (half, x = 0, up = 0) => [[x - half, up - half], [x + half, up - half], [x + half, up + half], [x - half, up + half], [x - half, up - half]].map(at)
const way = (id, tags, line) => ({ id: `way/${id}`, tags, line })
const COURSE = way('course', { leisure: 'golf_course' }, square(200))
const left = (things, sites = [MANOR]) => withoutHouses({ read: '2026-12-30', things }, sites).things.map(({ id }) => id.slice(id.indexOf('/') + 1))

it('tells of the streets, the golf, the water, the club and the open ground of an estate', () => {
  const courts = [0, 1, 2, 3, 4].map((i) => way(`court-${i}`, { leisure: 'pitch', barrier: 'fence' }, square(15, 500 + i * 40, 500)))
  const things = [COURSE, way('street', { highway: 'residential' }, [[-900, 300], [900, 300]].map(at)), way('green', { golf: 'green' }, square(10, 100)), way('lake', { natural: 'water' }, square(40, -600)), way('hazard', { natural: 'water' }, square(8, 50, 50)), way('brook', { waterway: 'stream' }, [[-900, 400], [900, 400]].map(at)), way('heath', { natural: 'heath' }, square(90, 0, -600)), ...courts]
  expect(left(things)).toEqual(things.map(({ id }) => id.slice(4)))
})

it('tells of nothing in an estate that could show a house or the edge of a plot', () => {
  const out = [
    { building: 'house' }, { building: 'yes', golf: 'clubhouse' }, { leisure: 'swimming_pool' }, { leisure: 'garden' }, { leisure: 'pitch' }, { golf: 'green' }, { natural: 'water' }, { barrier: 'hedge' }, { natural: 'tree' }, { landuse: 'grass' }, { landuse: 'residential' },
    { natural: 'wood' }, { amenity: 'parking' }, { natural: 'heath' }, { highway: 'service', service: 'driveway' }, { highway: 'service' }, { highway: 'footway' }, { highway: 'track' }, { man_made: 'something new' }, {},
  ]
  const things = [COURSE, ...out.map((tags, i) => way(i, tags, square(12, 500 + (i % 5) * 80, 400 - Math.floor(i / 5) * 200)))]
  expect(left(things)).toEqual(['course'])
  expect(left(things, [])).toHaveLength(things.length)
})

it('leaves out what only reaches into an estate, or goes round it, and lets alone what lies beyond', () => {
  const wood = { natural: 'wood' }
  expect(left([way('in', wood, square(100, 1050)), way('round', wood, square(3000)), way('past', { highway: 'service' }, [[-2000, 900], [2000, 900]].map(at)), way('beyond', wood, square(100, 1200)), way('house', { building: 'yes' }, square(10, 1100))])).toEqual(['beyond', 'house'])
})

it('fills the small clearings in what it does tell of, as a house may stand in one', () => {
  const heath = { id: 'relation/1', tags: { natural: 'heath' }, rings: [{ role: 'outer', ring: square(400) }, { role: 'inner', ring: square(50, 200) }, { role: 'inner', ring: square(120, -200) }] }
  const { things, leftOut } = withoutHouses({ things: [heath] }, [MANOR])
  expect([things[0].rings.map(({ ring }) => ring), leftOut]).toEqual([[heath.rings[0].ring, heath.rings[2].ring], true])
})

it('offers of OpenStreetMap no more of an estate than it draws, and says so', () => {
  const things = [{ ...COURSE, id: 'way/1' }, way(2, { building: 'yes' }, square(9, 400))]
  const told = JSON.parse(extractFile('isle', offered(withoutHouses({ read: '2026-12-30', things }, [MANOR])), ['isle-6'], clearOf([])).bytes)
  expect(told.elements.map(({ id }) => id)).toEqual([1])
  expect(told).toMatchObject({ leftOut: true })
  expect(told.changes).toContain('private estate')
})

it('puts our own house on the golf course and well away from any real one', () => {
  const house = (x) => way('house', { building: 'house' }, square(10, x))
  expect(plotFaults(MANOR, { things: [COURSE, house(APART + 20)] })).toEqual([])
  expect(plotFaults(MANOR, { things: [COURSE, house(APART)] }).join()).toContain('real building')
  expect(plotFaults(MANOR, { things: [COURSE, house(0)] }).join()).toContain('real building')
  expect(plotFaults(MANOR, { things: [house(300)] }).join()).toContain("somebody's plot")
})

it('plants trees that keep no gap in the shape of a house', () => {
  const size = 512
  const wood = new Uint8Array(size * size).fill(20)
  const gap = (canopy, half) => canopy.map((tall, i) => (Math.abs((i % size) - 256) <= half && Math.abs(Math.floor(i / size) - 256) <= half ? 0 : tall))
  const planted = (canopy, rest = {}) => plantTrees(canopy, { size, step: 1, x: 0, z: 0, circles: [[0, 0, 200]], streets: [], onCourse: () => false, ...rest })
  const share = (canopy, half) => {
    let trees = 0
    for (let y = 256 - half; y < 256 + half; y++) for (let x = 256 - half; x < 256 + half; x++) if (canopy[y * size + x] > 2) trees++
    return trees / (4 * half * half)
  }
  const house = gap(wood, 14)
  expect(share(house, 14)).toBe(0)
  const now = planted(house)
  expect(share(now, 14)).toBeGreaterThan(0.6 * share(planted(wood), 14)) // as full of trees as if no house had been there, but for a little
  expect(now[5]).toBe(20) // beyond the estate they stay as they were
  expect(planted(house, { onCourse: () => true })).toEqual(house)
  const street = planted(wood, { streets: [[6, 0, -300, 0, 300, 0]] })
  expect([...street.subarray(256 * size + 100, 256 * size + 400)].every((tall) => tall === 0)).toBe(true)
  expect(share(planted(new Uint8Array(size * size)), 200)).toBe(0)
})

it('lights an estate evenly, wherever its houses are', () => {
  const size = 64
  const cover = new Uint8Array(size * size).fill(KIND.trees)
  const some = cover.map((kind, i) => (i % 7 ? kind : KIND.built))
  const lamps = [cover, some].map((each) => gradeNear({ level: 6, half: 3125, colour: new Uint8Array(size * size * 3).fill(110), height: new Float32Array(size * size).fill(50), cover: each, up: { colour: () => 0.1, water: () => 0, lamp: () => 0.5 }, size, estates: [[0, 0, 1000]] }).lamp)
  const estate = lamps.map((lamp) => lamp.filter((_, i) => inEstate([[0, 0, 1000]], ((i % size) + 0.5) * (6250 / size) - 3125, (Math.floor(i / size) + 0.5) * (6250 / size) - 3125)))
  expect(estate[0]).toEqual(estate[1])
  expect(new Set(estate[0]).size).toBe(1)
  expect(lamps[0]).not.toEqual(lamps[1])
})

it('takes an estate only as a few rough circles about a private home that says nothing else of itself', () => {
  expect(siteFaults(MANOR)).toEqual([])
  expect(siteFaults({ ...MANOR, near: { id: 'way/1' } }).join()).toContain('tells its near')
  expect(siteFaults({ ...MANOR, home: undefined }).join()).toContain('not marked as a private home')
  expect(siteFaults({ ...MANOR, extract: undefined }).join()).toContain('which extract')
  expect(siteFaults({ ...MANOR, estate: [{ ...MIDDLE, lat: 1.5, metres: 1000 }] }).join()).toContain('stand on its estate')
  for (const estate of [[], true, [{ ...MIDDLE, metres: 1037 }], [{ ...MIDDLE, lat: 1.23456, metres: 1000 }], [{ ...MIDDLE, metres: 1000, name: 'Manor' }]]) expect(siteFaults({ ...MANOR, estate }).join()).toContain('rough circles')
})

it('draws an estate on a map like any other, and keeps every other private home on a bare one', () => {
  const { maps } = planMaps({ sites: [MANOR, { ...MANOR, id: 'lodge', lat: 5, estate: undefined }] })
  expect(maps.filter(({ level }) => level === 6).map(({ id, plain }) => [id, plain])).toEqual([['lodge-6', true], ['manor-6', undefined]])
  const { sites } = readSites()
  expect(sites.filter(({ home }) => home).filter((site) => !isBare(site))).toHaveLength(1)
})
