import { expect, it } from 'vitest'
import { fromEarth, toEarth } from '../../../src/world/maps/where.ts'
import { clearOf, withoutHomes } from './closest.mjs'
import { KIND, coverAddress } from './cover.mjs'
import { mendClouds } from './clouds.mjs'
import { dayIn } from './extracts.mjs'
import { blankShare, cloudShare, pictureFaults, pinFaults, siteFaults } from './faults.mjs'
import { blur, smaller } from './fields.mjs'
import { calm, gradeNear, ground, saltIn, spareLamps } from './grade.mjs'
import { listFaults, mapsFor, readSites } from './list.mjs'
import { pictureYear } from './levels.mjs'
import { HOSTS, bringLarge, get } from './net.mjs'
import { heightOf, offered, sortOut, trimmed } from './osm.mjs'
import { crownsIn, gridLines, groundAbout, inside, makeSite } from './site.mjs'
import { surveysIn } from './tiles.mjs'
import { APPROVED } from '../sources.mjs'
import { open } from '../../../src/world/maps/pack.ts'

const SIZE = 256
const filled = (rgb, noise = 12) => Uint8Array.from({ length: SIZE * SIZE * 3 }, (_, i) => rgb[i % 3] + ((i * 7919) % 97) / 97 * noise)
const level = (metres) => new Float32Array(SIZE * SIZE).fill(metres)
const SITE = { id: 'isle-inn', name: 'The Isle Inn', lat: 1.23456, lng: 2.34567, look: 90, width: 40, near: { id: 'way/1', name: 'Isle Inn', read: '2026-12-31' } }

it('refuses a blank picture, and lets a plain sea pass', () => {
  const blank = filled([255, 255, 255], 0)
  expect(blankShare({ colour: blank, height: level(80), size: SIZE })).toBe(1)
  expect(pictureFaults({ id: 'isle-4', colour: blank, height: level(80), size: SIZE }).join()).toContain('blank')
  expect(blankShare({ colour: blank, height: level(3000), cover: new Uint8Array(SIZE * SIZE).fill(KIND.snow), size: SIZE })).toBe(0)
  expect(blankShare({ colour: filled([8, 20, 40], 0), height: level(0), size: SIZE })).toBe(0)
  expect(pictureFaults({ id: 'isle-4', colour: filled([70, 90, 50]), height: level(80), size: SIZE })).toEqual([])
})

it('refuses cloud, and knows snow and bright sand from it', () => {
  const white = filled([225, 226, 228])
  expect(pictureFaults({ id: 'isle-4', colour: white, height: level(80), size: SIZE }).join()).toContain('cloud')
  expect(cloudShare({ colour: white, height: level(80), cover: new Uint8Array(SIZE * SIZE).fill(KIND.snow), size: SIZE })).toBe(0)
  expect(cloudShare({ colour: white, height: level(3000), size: SIZE })).toBe(0)
})

it('mends a cloud with the green of the same wood, and leaves the town beside it alone', () => {
  const cloud = (i) => i % SIZE > 100 && i % SIZE < 130 && i < SIZE * 40
  const cover = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => (i % SIZE < 160 ? KIND.trees : KIND.built))
  const colour = Uint8Array.from({ length: SIZE * SIZE * 3 }, (_, i) => (cloud(Math.floor(i / 3)) || cover[Math.floor(i / 3)] === KIND.built ? 215 : [30, 60, 32][i % 3]))
  mendClouds({ colour, cover, size: SIZE })
  const at = (x, y) => [...colour.subarray((y * SIZE + x) * 3, (y * SIZE + x) * 3 + 3)]
  expect(at(115, 20)).toEqual([30, 60, 32])
  expect(at(200, 20)).toEqual([215, 215, 215])
  expect(at(20, 20)).toEqual([30, 60, 32])
})

it('refuses a picture of the wrong size and heights that cannot be', () => {
  expect(pictureFaults({ id: 'isle-4', colour: new Uint8Array(12), height: level(1), size: SIZE }).join()).toContain('wrong size')
  expect(pictureFaults({ id: 'isle-4', colour: filled([70, 90, 50]), height: level(-32_768), size: SIZE }).join()).toContain('cannot be')
})

it('refuses a pin with no matching name, one too far from it, and one that says nothing', () => {
  const thing = { lat: SITE.lat, lng: SITE.lng, tags: { name: 'Old Isle Inn' } }
  expect(pinFaults(SITE, thing)).toEqual([])
  expect(pinFaults(SITE, { ...thing, tags: { name: 'Another House' } }).join()).toContain('is not called')
  expect(pinFaults(SITE, { ...thing, lat: SITE.lat + 0.01 }).join()).toContain('metres off')
  expect(pinFaults(SITE, null).join()).toContain('has no way/1')
  expect(siteFaults({ ...SITE, near: undefined }).join()).toContain('what it was found by')
})

it('refuses a place on the private list, by its name or by where it is', () => {
  expect(siteFaults(SITE)).toEqual([])
  expect(siteFaults(SITE, { hidden: [{ name: 'the isle inn', lat: NaN, lng: NaN }] }).join()).toContain('private list')
  expect(siteFaults(SITE, { hidden: [{ name: 'Elsewhere', lat: 1.2355, lng: 2.3457 }] }).join()).toContain('beside a place')
})

it('says no more of a private home than about where it is', () => {
  const home = { ...SITE, lat: 1.235, lng: 2.346, home: true, near: undefined }
  expect(siteFaults(home)).toEqual([])
  expect(siteFaults({ ...home, lat: 1.23456 }).join()).toContain('more closely')
  expect(siteFaults({ ...home, near: SITE.near }).join()).toContain('what it was found by')
})

it('draws nothing near a private home, its neighbours included', () => {
  const ring = (x) => [x, 0, x + 10, 0, x + 10, 10]
  const found = { buildings: [{ ring: ring(5) }, { ring: ring(400) }, { ring: ring(900) }], water: [[ring(20)]], areas: { pool: [ring(30), ring(700)] }, lines: [[6, 0, 0, 0, 900, 0]], streams: [], hedges: [ring(1)], trees: [[2, 2]] }
  const left = withoutHomes(found, [[0, 0]])
  expect(left.buildings.map(({ ring: [x] }) => x)).toEqual([900])
  expect([left.water.length, left.areas.pool.length, left.lines.length, left.hedges.length, left.trees.length]).toEqual([0, 1, 0, 0, 0])
})

it('tells what is far from a private home from what is beside it, as homes stand in the list', () => {
  const clear = clearOf([{ lat: 1.235, lng: 2.346, home: true }])
  expect([clear(1.236, 2.346), clear(1.245, 2.346), clear(56, -3)]).toEqual([false, true, true])
})

it('asks only listed servers, over HTTPS, and gives up on what is too large or never comes', async () => {
  await expect(get('https://example.com/x')).rejects.toThrow('may ask')
  await expect(get('http://s3.amazonaws.com/x')).rejects.toThrow('may ask')
  const large = async () => new Response(new Uint8Array(100))
  await expect(get('https://s3.amazonaws.com/x', { ask: large, most: 50 })).rejects.toThrow('larger')
  const tired = async () => new Response('', { status: 302, headers: { location: 'https://example.com' } })
  await expect(get('https://s3.amazonaws.com/x', { ask: tired, wait: 0 })).rejects.toThrow('302')
  const gone = async () => new Response('', { status: 404 })
  expect(await get('https://s3.amazonaws.com/x', { ask: gone, missing: true })).toBe(null)
  const elsewhere = async () => new Response('', { status: 302, headers: { location: 'https://s3.amazonaws.com/x' } })
  await expect(bringLarge('https://download.geofabrik.de/x', 'nowhere', { ask: elsewhere, most: 9 })).rejects.toThrow('may ask')
})

it('credits each survey that the heights came from, and stops at one nobody has read the terms of', () => {
  const credits = surveysIn('etopo1/a.tif, srtm/b.tif,gmted/c.tif, nrcan_cdem/d.tif')
  expect(credits).toEqual(['heights-etopo1', 'heights-usgs', 'heights-canada'])
  for (const id of credits) expect(APPROVED[id].wording).toBeTruthy()
  expect(() => surveysIn('data.gv.at/austria.tif')).toThrow('whose terms nobody has read')
})

it('tells no server whose work this is', async () => {
  let heads
  await get('https://s3.amazonaws.com/x', { ask: async (_, options) => ((heads = options.headers), new Response('x')) })
  expect(heads).toEqual({ 'User-Agent': 'map-baker/1.0' })
  expect(Object.keys(HOSTS).some((host) => /google/.test(host))).toBe(false)
})

it('keeps no names, addresses or notes from OpenStreetMap', () => {
  const geometry = [{ lat: 0, lon: 0 }, { lat: 0, lon: 0.001 }, { lat: 0.001, lon: 0.001 }, { lat: 0, lon: 0 }]
  const kept = trimmed({ osm3s: { timestamp_osm_base: '2026-12-30T00:00:00Z' }, elements: [{ type: 'way', id: 7, tags: { building: 'house', name: 'Dunroamin', 'addr:street': 'High Street', height: '9' }, geometry }] })
  expect(JSON.stringify(kept)).not.toMatch(/Dunroamin|High Street/)
  expect(kept.read).toBe('2026-12-30')
  const { buildings } = sortOut(kept, { lat: 0, lng: 0, turn: 0 })
  expect(buildings[0].ring).toHaveLength(6)
  expect(buildings[0].ring[2]).toBeCloseTo(111.4, 0)
  expect(heightOf(buildings[0].tags)).toMatchObject({ ridge: 9, guess: 0 })
  expect(heightOf({ building: 'yes', 'building:levels': '4' }).ridge).toBeCloseTo(13)
  expect(heightOf({ building: 'yes', height: '50' }, 9, 10)).toMatchObject({ ridge: 9, guess: 1 })
  expect(heightOf({ building: 'yes', height: '50' }, 9, 40)).toMatchObject({ ridge: 50, guess: 0 })
  expect(heightOf({ building: 'church' })).toMatchObject({ ridge: 14, guess: 1 })
})

it('offers what a map was drawn from, less what stands by a private home', () => {
  const thing = (id, lat) => ({ id, tags: { building: 'yes' }, line: [[lat, 1], [lat, 1.1]] })
  const { features, attribution } = offered({ read: '2026-12-30', things: [thing('way/1', 0), thing('way/2', 5)] }, (lat) => lat > 1)
  expect(features).toEqual([{ type: 'Feature', id: 'way/2', properties: { building: 'yes' }, geometry: { type: 'LineString', coordinates: [[1, 5], [1.1, 5]] } }])
  expect(attribution).toContain('OpenStreetMap')
})

it('joins the ways of a lake into one ring with its island', () => {
  const at = (...pairs) => pairs.map(([lat, lon]) => ({ lat, lon }))
  const members = [{ role: 'outer', geometry: at([0, 0], [0, 1], [1, 1]) }, { role: 'outer', geometry: at([0, 0], [1, 0], [1, 1]) }, { role: 'inner', geometry: at([0.4, 0.4], [0.4, 0.6], [0.6, 0.6], [0.4, 0.4]) }]
  const { things: [{ rings }] } = trimmed({ elements: [{ type: 'relation', id: 1, tags: { natural: 'water' }, members }] })
  expect(rings.map(({ role, ring }) => [role, ring.length])).toEqual([['outer', 5], ['inner', 4]])
})

it('blurs as an average does, and halves a picture evenly', () => {
  const dot = new Float32Array(81)
  dot[40] = 1
  const soft = blur(dot, 9, 1, 1)
  expect(soft.reduce((sum, value) => sum + value)).toBeCloseTo(1, 5)
  expect(soft[40]).toBeCloseTo(1 / 9, 5)
  expect([...smaller(Float32Array.from([1, 3, 5, 7]), 2, 1)]).toEqual([4])
})

it('takes the light of the level round it at the rim, and shows a lagoon lighter than the deep', () => {
  const up = { colour: (_x, _y, k) => [0.02, 0.05, 0.12][k], water: () => 1, lamp: () => 0 }
  const cover = new Uint8Array(SIZE * SIZE).fill(KIND.water)
  const colour = Uint8Array.from({ length: SIZE * SIZE * 3 }, (_, i) => (Math.floor(i / 3) % SIZE < SIZE / 2 ? [8, 20, 45] : [60, 165, 160])[i % 3])
  const { out, water } = gradeNear({ level: 5, half: 12_500, colour, height: level(0), cover, up, size: SIZE })
  const at = (x) => out.subarray((100 * SIZE + x) * 3, (100 * SIZE + x) * 3 + 3)
  expect(Math.min(...water)).toBeGreaterThan(0.99)
  expect(at(40)[1]).toBeCloseTo(0.05, 3)
  expect(at(200)[1]).toBeGreaterThan(0.2)
  expect(at(200)[0]).toBeLessThan(at(200)[1] / 3)
  const hazy = gradeNear({ level: 5, half: 12_500, colour, height: level(0), cover, up, size: SIZE, cloudy: true })
  expect(hazy.out[(100 * SIZE + 200) * 3 + 1]).toBeCloseTo(0.05, 3)
})

it('holds bright sand back from white, in order, and leaves snow and woods alone', () => {
  const calmed = (...dot) => (calm(dot, 0), dot)
  const [bright, brighter] = [calmed(0.8, 0.6, 0.45), calmed(1.5, 1.1, 0.85)]
  expect(bright[0]).toBeLessThan(0.65)
  expect(brighter[0]).toBeGreaterThan(bright[0])
  expect(brighter[0]).toBeLessThan(0.7)
  expect(bright[0] / bright[2]).toBeCloseTo(0.8 / 0.45, 5)
  expect(calmed(0.8, 0.82, 0.85)).toEqual([0.8, 0.82, 0.85])
  expect(calmed(0.1, 0.2, 0.05)).toEqual([0.1, 0.2, 0.05])
})

it('keeps dark between the lamps of a city, and leaves a village its light', () => {
  const lit = (share, level = 6) => {
    const lamp = Float32Array.from({ length: SIZE * SIZE }, (_, i) => ((i * 7919) % 100 < share ? 0.9 : 0))
    spareLamps(lamp, SIZE, level)
    return Math.max(...lamp.subarray(100 * SIZE, 101 * SIZE))
  }
  expect(lit(10)).toBeCloseTo(0.9, 5)
  expect(lit(90, 3)).toBeCloseTo(0.9, 5)
  expect(lit(90)).toBeLessThan(0.5)
  expect(lit(90)).toBeGreaterThan(0.2)
})

it('knows a shore the survey shows as standing high for sea, and a pond on a hill for none', () => {
  const water = Float32Array.from({ length: SIZE * SIZE }, (_, i) => (i % SIZE < 120 || (i % SIZE > 180 && i % SIZE < 220) ? 1 : 0))
  const height = Float32Array.from(water, (_, i) => (i % SIZE < 60 ? 0 : i % SIZE < 120 ? 5 : 40))
  const salt = saltIn(water, height, SIZE)
  const at = (x) => salt[100 * SIZE + x]
  expect([at(20), at(100), at(200)]).toEqual([1, 1, 0])
})

it('keeps a desert the colour of sand and a wood green', () => {
  const [r, g, b] = ground(205, 160, 118)
  expect(r > g && g > b).toBe(true)
  const wood = ground(42, 52, 34)
  expect(wood[1]).toBeGreaterThan(wood[0])
})

it('uses the picture that covers the place', () => {
  expect(pictureYear({ lat: 56, lng: -3 }, 200_000)).toBe(2017)
  expect(pictureYear({ lat: 30, lng: 35 }, 3125)).toBe(2016)
  expect(coverAddress(-18, -153)).toContain('S18W153')
  expect(dayIn('https://download.geofabrik.de/asia/jordan/jordan-261230.osm.pbf')).toBe('2026-12-30')
})

const ground30 = (map) => ({ map, height: new Float32Array(SIZE * SIZE).fill(30), cover: new Uint8Array(SIZE * SIZE).fill(KIND.grass) })
it('packs a place that the page can read, with nothing but the ground for a private home', () => {
  const map = { ...SITE, turn: 0, half: 12_500 }
  const osm = trimmed({ elements: [{ type: 'way', id: 7, tags: { building: 'house', height: '9' }, geometry: [[0, 0], [0, 12], [9, 12], [9, 0], [0, 0]].map(([x, up]) => { const [lat, lon] = toEarth(map, x + 30, up); return { lat, lon } }) }] })
  const options = { maps: ['isle-1'], layers: [ground30(map)], surveys: ['heights-usgs'] }
  const read = (file, name) => { const { part } = open(file); return part.has(name) }
  const full = makeSite(SITE, { ...options, osm })
  expect(open(full).told).toMatchObject({ look: 90, width: 40, maps: ['world', 'isle-1'], sources: ['heights-usgs', 'worldcover', 'openstreetmap'] })
  expect(read(full, 'osm')).toBe(true)
  const home = makeSite({ ...SITE, home: true }, { ...options, osm: null, homes: [SITE] })
  expect([read(home, 'osm'), read(home, 'canopy')]).toEqual([false, false])
  expect(open(home).told.sources).toEqual(['heights-usgs', 'worldcover'])
})

it('reads the ground through maps whose middles are elsewhere', () => {
  const middle = toEarth({ ...SITE, turn: 0 }, 800, 0)
  const map = { lat: middle[0], lng: middle[1], turn: 0, half: 3125 }
  const height = Float32Array.from({ length: SIZE * SIZE }, (_, i) => ((i % SIZE) + 0.5) / SIZE * 6250) // rises a metre in a metre to the east
  const ground_ = groundAbout(SITE, [{ map, height, cover: new Uint8Array(SIZE * SIZE) }])
  expect(ground_.height(0, 0)).toBeCloseTo(3125 - 800, 0)
  expect(ground_.height(100, 50)).toBeCloseTo(3125 - 700, 0)
  expect(() => ground_.height(9000, 0)).toThrow('beyond its maps')
})

it('finds each tree once, and none on a roof', () => {
  const size = 128
  const canopy = Uint8Array.from({ length: size * size }, (_, i) => {
    const [x, y] = [i % size, Math.floor(i / size)]
    return Math.max(0, ...[[40, 40], [80, 90]].map(([a, b]) => 14 - 2 * Math.hypot(x - a, y - b)))
  })
  expect(crownsIn(canopy, { size }).map(([x, z]) => [Math.round(x + 63.5), Math.round(z + 63.5)]).sort()).toEqual([[40, 40], [80, 90]])
  expect(crownsIn(canopy, { size, clear: (x) => x < 0 })).toHaveLength(1)
  expect(inside([0, 0, 10, 0, 10, 10, 0, 10], 5, 5)).toBe(true)
  expect(gridLines().every((value, i, all) => !i || value > all[i - 1])).toBe(true)
})

it('has a list of places that hangs together, with an approved source for every credit', () => {
  const list = readSites()
  expect(listFaults(list)).toEqual([])
  for (const site of list.sites) {
    const six = mapsFor(site, list.maps)
    for (const map of six) expect(Math.hypot(...fromEarth(map, site.lat, site.lng))).toBeLessThanOrEqual(map.half * 0.4 + 1)
    if (site.home) expect(six[5].plain).toBe(true)
  }
  for (const id of ['sentinel-2-2016', 'worldcover', 'canopy-height', 'heights-eudem']) expect(APPROVED[id].wording).toBeTruthy()
})
