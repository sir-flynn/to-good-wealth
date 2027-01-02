import { expect, it } from 'vitest'
import { toEarth } from '../../../src/world/maps/where.ts'
import { extractFile } from '../extract.mjs'
import { KIND } from './cover.mjs'
import { APART, inEstate, plantTrees, plotFaults, withoutHouses, withoutPonds } from './estates.mjs'
import { siteFaults } from './faults.mjs'
import { gradeNear, raiseWoods } from './grade.mjs'
import { HUSH, clearOf, isBare } from './homes.mjs'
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
  const things = [COURSE, way('street', { highway: 'residential' }, [[-1100, 300], [1100, 300]].map(at)), way('green', { golf: 'green' }, square(10, 100)), way('lake', { natural: 'water' }, square(40, -600)), way('hazard', { natural: 'water' }, square(8, 50, 50)), way('brook', { waterway: 'stream' }, [[-900, 400], [900, 400]].map(at)), way('heath', { natural: 'heath' }, square(90, 0, -600)), ...courts]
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

it('takes a street with a loose end and hardly a house along it for a drive, and leaves the rest of the street', () => {
  const street = (id, ...spots) => way(id, { highway: 'residential' }, spots.map(at))
  const house = (id, x, up) => way(id, { building: 'house' }, square(8, x, up))
  const through = street('through', [-1100, 0], [-400, 0], [0, 0], [400, 0], [1100, 0])
  const close = [street('close', [-400, 0], [-400, 200]), ...[60, 90, 120, 150, 180].map((up, i) => house(`home-${i}`, -370, up))]
  const drive = [street('drive', [0, 0], [0, 100]), street('drive-end', [0, 100], [0, 200]), house('manor', 30, 200), house('garage', 30, 170)]
  const partly = street('partly', [1100, 300], [400, 300], [400, 200])
  const crossing = street('crossing', [400, 300], [400, 0])
  const { things, leftOut } = withoutHouses({ things: [through, ...close, ...drive, partly, crossing] }, [MANOR])
  expect(things.map(({ id }) => id)).toEqual(['way/through', 'way/close', 'way/partly', 'way/crossing'])
  expect([things[0], things[2].line, leftOut]).toEqual([through, partly.line.slice(0, 2), true])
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

/** Every dot within some metres of the middle of a map. */
const withinOf = (list, { size, half }, metres) => list.filter((_, i) => Math.hypot(((i % size) + 0.5) * ((2 * half) / size) - half, (Math.floor(i / size) + 0.5) * ((2 * half) / size) - half) < metres)

it('lights an estate evenly, wherever its houses are, and however uneven the map round it is', () => {
  const size = 64
  const cover = new Uint8Array(size * size).fill(KIND.trees)
  const some = cover.map((kind, i) => (i % 7 ? kind : KIND.built))
  const lamps = [cover, some].map((each) => gradeNear({ level: 6, half: 3125, colour: new Uint8Array(size * size * 3).fill(110), height: new Float32Array(size * size).fill(50), cover: each, up: { colour: () => 0.1, water: () => 0, lamp: () => 0.5 }, size, estates: [[0, 0, 1000]] }).lamp)
  const estate = lamps.map((lamp) => lamp.filter((_, i) => inEstate([[0, 0, 1000]], ((i % size) + 0.5) * (6250 / size) - 3125, (Math.floor(i / size) + 0.5) * (6250 / size) - 3125)))
  expect(estate[0]).toEqual(estate[1])
  expect(new Set(estate[0]).size).toBe(1)
  expect(lamps[0]).not.toEqual(lamps[1])
  const { lamp } = gradeNear({ level: 5, half: 3125, colour: new Uint8Array(size * size * 3).fill(110), height: new Float32Array(size * size).fill(50), cover, up: { colour: () => 0.1, water: () => 0, lamp: (x, y) => ((x + y) % 5 ? 0.2 : 0.7) }, size, estates: [[0, 0, 1000]] })
  const within = withinOf(lamp, { size, half: 3125 }, 1000)
  expect(new Set(within).size).toBe(1)
  expect(within[0]).toBeCloseTo(0.3 * (0.3 + 1.6 * 0.1), 2)
})

it('raises the woods with no clearing that can be read, on an estate or about a private home', () => {
  const map = { size: 256, half: 1562.5 } // about as many metres to a dot as on the fifth map
  const n = map.size ** 2
  const wood = new Uint8Array(n).fill(KIND.trees)
  /** Gardens of four dots by four, one to every ten. */
  const gardens = wood.map((kind, i) => (i % map.size % 10 < 4 && Math.floor(i / map.size) % 10 < 4 ? KIND.built : kind))
  const one = wood.map((kind, i) => (Math.abs((i % map.size) - 128) < 2 && Math.abs(Math.floor(i / map.size) - 128) < 2 ? KIND.built : kind))
  const raised = (cover, rest) => {
    const height = new Float32Array(n)
    raiseWoods({ out: new Float32Array(n * 3), water: new Float32Array(n), height, cover, metres: 9, half: map.half, ...rest })
    return height
  }
  const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length
  for (const [rest, metres] of [[{ estates: [[0, 0, 1000]] }, 1000], [{ homes: [[0, 0, HUSH]] }, HUSH]]) {
    const [whole, holed, single, open] = [raised(wood, rest), raised(gardens, rest), raised(one, rest), raised(gardens)]
    /** How much lower the gardens stand than the ground between them, as a share of how high the woods stand. */
    const pit = (height) => {
      const garden = withinOf(gardens, map, metres).map((kind) => kind === KIND.built)
      const within = withinOf(height, map, metres)
      return (mean(within.filter((_, i) => !garden[i])) - mean(within.filter((_, i) => garden[i]))) / mean(within)
    }
    expect(pit(open)).toBeGreaterThan(0.9)
    expect(Math.abs(pit(holed) - pit(whole))).toBeLessThan(0.02)
    expect(single.reduce((most, value, i) => Math.max(most, Math.abs(value - whole[i])), 0)).toBeLessThan(0.3)
    expect(mean(withinOf(holed, map, metres))).toBeGreaterThan(5) // and still they stand
    expect(holed[5]).toBe(open[5])
  }
})

it('brings the woods back round quiet ground as the map raises them, without the trees of a street', () => {
  const map = { size: 256, half: 1562.5 }
  const n = map.size ** 2
  // one tree to every sixty-four dots: none of them is a wood, so nothing may stand there once the quiet ground has ended
  const cover = Uint8Array.from({ length: n }, (_, i) => (i % map.size % 8 === 0 && Math.floor(i / map.size) % 8 === 0 ? KIND.trees : KIND.built))
  const height = new Float32Array(n)
  raiseWoods({ out: new Float32Array(n * 3), water: new Float32Array(n), height, cover, metres: 9, half: map.half, homes: [[0, 0, HUSH]] })
  const metresAt = (i) => Math.hypot(((i % map.size) + 0.5) * (2 * map.half / map.size) - map.half, (Math.floor(i / map.size) + 0.5) * (2 * map.half / map.size) - map.half)
  const edge = Array.from(height.keys()).filter((i) => metresAt(i) > HUSH * 1.3 && metresAt(i) < HUSH * 1.39)
  expect(edge.filter((i) => cover[i] === KIND.trees).length).toBeGreaterThan(5)
  expect(edge.reduce((most, i) => Math.max(most, height[i]), 0)).toBeLessThan(0.2)
})

it('takes no small pond from the survey of the ground, on an estate or about a private home', () => {
  const map = { size: 256, half: 1000 }
  const cover = new Uint8Array(map.size ** 2).fill(KIND.trees)
  const dig = (left, top, wide) => { for (let y = top; y < top + wide; y++) for (let x = left; x < left + wide; x++) cover[y * map.size + x] = KIND.water }
  dig(128, 128, 3) // about 550 square metres
  dig(100, 100, 8) // about 3,900
  dig(5, 5, 3)
  const wet = (rest) => {
    const left = withoutPonds(cover, { ...map, ...rest })
    return [128 * 256 + 128, 100 * 256 + 100, 5 * 256 + 5].map((i) => left[i] === KIND.water)
  }
  expect(wet({ estates: [[0, 0, 700]] })).toEqual([false, true, true])
  expect(wet({ homes: [[0, 0, HUSH]] })).toEqual([false, true, true])
  expect(wet({})).toEqual([true, true, true])
})

it('takes an estate only as a few rough circles about a private home that says nothing else of itself', () => {
  expect(siteFaults(MANOR)).toEqual([])
  expect(siteFaults({ ...MANOR, lat: 1.2301 }).join()).toContain('more closely')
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
