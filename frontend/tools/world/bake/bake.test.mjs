import { inflateRawSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { fromEarth, toEarth } from '../../../src/world/maps/where.ts'
import { KIND, coverAddress } from './cover.mjs'
import { mendClouds } from './clouds.mjs'
import { dayIn } from './extracts.mjs'
import { blankShare, cloudShare, pictureFaults, pinFaults, siteFaults } from './faults.mjs'
import { blur, smaller } from './fields.mjs'
import { calm, gradeNear, ground, raiseWoods, saltIn, spareLamps } from './grade.mjs'
import { listFaults, mapsFor, readSites } from './list.mjs'
import { pictureYear } from './levels.mjs'
import { HOSTS, bringLarge, get } from './net.mjs'
import { aboutMap, heightOf, heightTold, offered, plainTags, sortOut, trimmed } from './osm.mjs'
import { inside, isBare } from './homes.mjs'
import { crownsIn, gridLines, groundAbout, makeSite } from './site.mjs'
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
  const named = (name, more) => siteFaults({ ...SITE, ...more }, { hidden: [{ name, lat: NaN, lng: NaN }] }).join()
  expect(named('Isle-Inn', { name: undefined })).toContain('private list') // the id alone
  expect(named('Dunroamin', { near: { ...SITE.near, name: 'Dún Roamin Lodge' } })).toContain('private list')
  expect(named('Dunroamin', { tall: { metres: 9, from: 'https://example.com/dun_roamin' } })).toContain('private list')
  expect(named(' - ')).toBe('')
  expect(siteFaults(SITE, { hidden: [{ name: 'Elsewhere', lat: 1.2355, lng: 2.3457 }] }).join()).toContain('beside a place')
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

it('passes on no words but those it knows, even from what was taken before it chose them', () => {
  const line = [[0, 0], [0, 0.001], [0.001, 0.001], [0, 0]]
  const tags = { building: 'Dunroamin House', service: 'dunroamin', amenity: 'the old rectory', width: 'narrow', 'building:levels': '2;1', height: "12'6", 'roof:shape': 'gabled;hipped' }
  const kept = { building: 'yes', 'building:levels': '2;1', height: "12'6", 'roof:shape': 'gabled;hipped' }
  expect(offered({ things: [{ id: 'way/1', tags, line }] }).elements[0].tags).toEqual(kept)
  expect(sortOut({ things: [{ id: 'way/1', tags, line }] }, { lat: 0, lng: 0, turn: 0 }).buildings[0].tags).toEqual(kept)
  expect(plainTags({ highway: 'Dunroamin Drive', golf: 'dunroamin', natural: 'dunroamin', barrier: 'hedge' })).toEqual({ highway: 'yes', golf: 'yes', barrier: 'hedge' })
  expect(plainTags({ building: 'retail;residential', highway: 'footway', layer: '-1', intermittent: 'yes' })).toEqual({ building: 'retail;residential', highway: 'footway', layer: '-1', intermittent: 'yes' })
})

it('tells a tower or an arch from the building it belongs to', () => {
  // the Balmoral: nine storeys, and the height of its clock
  expect(heightOf({ building: 'hotel', height: '75.0', 'building:levels': '9' })).toMatchObject({ ridge: 40.5, guess: 1 })
  // Wembley: its roof is as high as it says, and its arch is no building
  expect(heightOf({ building: 'stadium', height: '52' }, 7, 258)).toMatchObject({ ridge: 52, guess: 0 })
  const square = [[0, 0], [0, 0.001], [0.001, 0.001], [0, 0]]
  const block = (tags) => sortOut({ things: [{ id: 'way/1', tags, line: square }] }, { lat: 0, lng: 0, turn: 0 }).buildings.length
  expect([block({ building: 'stadium', height: '134', 'building:levels': '0' }), block({ building: 'stadium', height: '52' }), block({ building: 'shed', 'building:levels': '0' })]).toEqual([0, 1, 1])
  // one great room, and a height in feet
  expect(heightOf({ building: 'church', height: '15', 'building:levels': '1' })).toMatchObject({ ridge: 15, guess: 0 })
  expect(heightOf({ building: 'office', height: "100'" }, 7, 40).ridge).toBeCloseTo(30.48)
  expect(heightTold({ metres: 39 })).toMatchObject({ ridge: 39, guess: 0 })
  expect(heightTold({ storeys: 6 }).ridge).toBeCloseTo(19.2)
  expect(heightTold({ storeys: 6 }).guess).toBe(1)
})

const ringOf = (half, [x, up] = [0, 0]) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => toEarth({ ...SITE, turn: 0 }, x + a * half, up + b * half))
it('keeps courtyards open, and both parts of a lake that is in two', () => {
  const about = { ...SITE, turn: 0 }
  const [here, there] = [[0, 0], [300, 0]]
  const rings = [['outer', ringOf(50, here)], ['outer', ringOf(50, there)], ['inner', ringOf(20, there)]].map(([role, ring]) => ({ role, ring }))
  const { buildings, water } = sortOut({ things: [{ id: 'relation/1', tags: { building: 'hotel' }, rings }, { id: 'relation/2', tags: { natural: 'water' }, rings }] }, about)
  expect(buildings.map(({ yards }) => yards.length)).toEqual([0, 1])
  expect(water.map(({ length }) => length)).toEqual([1, 2])
  const touching = ringOf(20, [80, 0]) // of its corners, two are on the edge of the wood that it is in
  const { areas } = sortOut({ things: [{ id: 'relation/3', tags: { natural: 'wood' }, rings: [{ role: 'outer', ring: ringOf(100) }, { role: 'inner', ring: [touching[1], touching[2], touching[3], touching[0], touching[1]] }] }] }, about)
  expect(areas.wood.map(({ length }) => length)).toEqual([2])
})

it('tells of the clearings of a wood by themselves, each with the wood that it is in', () => {
  const about = { ...SITE, turn: 0 }
  const rings = [['outer', ringOf(50)], ['outer', ringOf(80, [300, 0])], ['inner', ringOf(20, [270, 0])], ['inner', ringOf(10, [340, 0])]].map(([role, ring]) => ({ role, ring }))
  const things = [{ id: 'way/3', tags: { natural: 'wood' }, line: ringOf(9, [5000, 0]) }, { id: 'relation/1', tags: { natural: 'wood' }, rings }, { id: 'way/2', tags: { leisure: 'park' }, line: ringOf(30, [0, 200]) }]
  expect(sortOut({ things }, about).areas.wood.map(({ length }) => length)).toEqual([1, 1, 3])
  const file = makeSite(SITE, { maps: ['isle-1'], layers: [ground30({ ...about, half: 12_500 })], surveys: ['heights-usgs'], osm: { things } })
  const osm = JSON.parse(inflateRawSync(open(file).part.get('osm')))
  expect([osm.areas.wood.length, osm.areas.park.length]).toEqual([2, 1]) // the first wood is too far off to be told of
  expect(osm.holes.park).toBe(undefined)
  expect(osm.holes.wood.map(([of, x]) => [of, x])).toEqual([[1, 250], [1, 330]])
})

it('leaves a river that runs only after rain as the dry bed that the picture shows', () => {
  const line = [[0, 0], [0, 0.01]]
  const river = (tags) => sortOut({ things: [{ id: 'way/1', tags: { waterway: 'river', ...tags }, line }] }, { lat: 0, lng: 0, turn: 0 }).streams.length
  expect([river({}), river({ intermittent: 'yes' }), river({ intermittent: 'no' })]).toEqual([1, 0, 1])
})

it('keeps hedges and single trees about each place, wherever on the map it stands', () => {
  const map = { lat: 1, lng: 2, turn: 0 }
  const [lat, lng] = toEarth(map, 1200, 0)
  const tree = (x) => { const [a, b] = toEarth(map, x, 0); return { type: 'node', id: x, lat: a, lon: b, tags: { natural: 'tree' } } }
  const { things } = aboutMap(map, { elements: [tree(0), tree(1300), tree(2000)] }, [{ lat, lng }])
  expect(things.map(({ id }) => id)).toEqual(['node/1300'])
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

it('shows a great lake as a lake from far off, however deep its bed, and the sea as the sea', () => {
  const up = { colour: (_x, _y, k) => [0.02, 0.05, 0.12][k], water: () => 1, lamp: () => 0 }
  const cover = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => (i % SIZE > 180 || i % SIZE < 60 ? KIND.water : KIND.grass))
  const charted = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => (i % SIZE > 180 ? 255 : 0))
  const colour = new Uint8Array(SIZE * SIZE * 3).fill(90)
  const { out, water } = gradeNear({ level: 2, half: 800_000, colour, height: level(-170), cover, charted, lights: new Uint8Array(SIZE * SIZE * 3), up, size: SIZE })
  const at = (x) => [...out.subarray((100 * SIZE + x) * 3, (100 * SIZE + x) * 3 + 3)]
  expect([30, 120, 220].map((x) => Math.round(water[100 * SIZE + x]))).toEqual([1, 0, 1])
  expect(at(220)[2]).toBeCloseTo(0.12, 3)
  expect(at(30)[2]).toBeCloseTo(0.042, 3)
})

it('paints over ground that came out spoilt, and nothing else', () => {
  const cover = new Uint8Array(SIZE * SIZE).fill(KIND.crops)
  const inside = (i) => Math.hypot((i % SIZE) - 60, Math.floor(i / SIZE) - 60) < 15
  const colour = Uint8Array.from({ length: SIZE * SIZE * 3 }, (_, i) => (inside(Math.floor(i / 3)) ? [2, 5, 251] : [90, 95, 50])[i % 3])
  mendClouds({ colour, cover, size: SIZE, spoilt: [[60, 60, 30]] })
  const at = (x, y) => [...colour.subarray((y * SIZE + x) * 3, (y * SIZE + x) * 3 + 3)]
  expect(at(200, 200)).toEqual([90, 95, 50])
  for (const [k, value] of [90, 95, 50].entries()) expect(Math.abs(at(60, 60)[k] - value)).toBeLessThan(4)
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

it('raises a wood, and not the trees of a street', () => {
  const cover = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => (i % SIZE < 100 || (i % 8 === 0 && Math.floor(i / SIZE) % 8 === 0) ? KIND.trees : KIND.built))
  const height = level(20)
  raiseWoods({ out: new Float32Array(SIZE * SIZE * 3), water: level(0), height, cover, metres: 9 })
  const [wood, street] = [height[80 * SIZE + 50], height[80 * SIZE + 200]]
  expect(cover[80 * SIZE + 200]).toBe(KIND.trees)
  expect([wood > 25, street]).toEqual([true, 20])
  // no two dots a few apart are more alike than others, or a wood would be ruled with lines
  const likeness = []
  for (let down = 0; down < 6; down++) for (let across = -6; across <= 6; across++) if (Math.hypot(down, across) > 3) {
    let sum = 0
    for (let y = 40; y < 200; y++) for (let x = 20; x < 80; x++) sum += Math.abs(height[y * SIZE + x] - height[(y + down) * SIZE + x + across])
    likeness.push(sum)
  }
  expect(Math.min(...likeness)).toBeGreaterThan(Math.max(...likeness) * 0.8)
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

it('gives a place\'s own building the height that its list says, and tells of courtyards by themselves', async () => {
  const map = { ...SITE, turn: 0, half: 12_500 }
  const things = [{ id: 'way/2', tags: { building: 'yes' }, line: ringOf(10, [80, 0]) }, { id: 'way/1', tags: { building: 'yes' }, rings: [{ role: 'outer', ring: ringOf(30) }, { role: 'inner', ring: ringOf(10) }] }]
  const file = makeSite({ ...SITE, tall: { metres: 39, from: 'a book' } }, { maps: ['isle-1'], layers: [ground30(map)], surveys: ['heights-usgs'], osm: { things } })
  const osm = JSON.parse(inflateRawSync(open(file).part.get('osm')))
  expect(osm.heights).toEqual([[39, 39, 0], [7, 4.8, 1]])
  expect(osm.yards.map(([of, ...yard]) => [of, yard.length])).toEqual([[0, 8]])
  expect(siteFaults({ ...SITE, tall: { metres: 39 } }).join()).toContain('how tall')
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
    expect(Boolean(six[5].plain)).toBe(isBare(site))
  }
  for (const id of ['sentinel-2-2016', 'worldcover', 'canopy-height', 'heights-eudem']) expect(APPROVED[id].wording).toBeTruthy()
})
