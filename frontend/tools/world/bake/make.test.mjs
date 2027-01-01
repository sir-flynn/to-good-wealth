// Bakes a whole place from an invented world, with nothing asked of the internet. It needs the baker's own packages, which the checks on GitHub install.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { open } from '../../../src/world/maps/pack.ts'
import { toEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { creditFaults } from './faults.mjs'
import { chance } from './fields.mjs'
import { gather, outlinedFor } from './gather.mjs'
import { LEVELS } from './levels.mjs'
import { mapJob, markOf, recipeFiles, siteJob } from './made.mjs'
import { make } from './make.mjs'
import { HOSTS } from './net.mjs'
import { sharp } from './sharp.mjs'
import { shelfIn, spotOf } from './shelf.mjs'
import { makeSite } from './site.mjs'
import { tileShelf } from './tiles.mjs'

const INSTALLED = existsSync(new URL('node_modules/sharp', import.meta.url))
const test = it.skipIf(!INSTALLED && !process.env.CI)
const SIZE = 256
const PLACE = { lat: 11.5, lng: 40.5, turn: 0 }
const SITE = { id: 'isle', ...PLACE, look: 90, width: 40, near: { id: 'way/1', name: 'Isle Inn', read: '2026-12-31' } }
const six = [1, 2, 3, 4, 5, 6].map((level) => ({ id: `isle-${level}`, level, half: LEVELS[level].half, ...PLACE, within: level > 1 ? `isle-${level - 1}` : null }))

const work = mkdtempSync(join(tmpdir(), 'tgw-made-'))
afterAll(() => rmSync(work, { recursive: true, force: true }))

/** An invented world: brown, lit, 300 metres high and built on, as the real servers would send it. `sky` may turn its pictures white. */
async function serverOf({ sky = false } = {}) {
  const noisy = (rgb, size, noise) => Buffer.from(Uint8Array.from({ length: size * size * 3 }, (_, i) => rgb[i % 3] + chance(Math.floor(i / 3) % size, Math.floor(i / 3 / size)) * noise))
  const picture = (rgb, size, kind, noise = 40) => sharp(noisy(rgb, size, noise), { raw: { width: size, height: size, channels: 3 } }).toFormat(kind).toBuffer()
  const [marble, lights, near, height] = await Promise.all([picture([90, 80, 50], 512, 'jpeg'), picture([90, 60, 10], 512, 'png'), sky ? picture([255, 255, 255], 256, 'jpeg', 0) : picture([80, 85, 55], 256, 'jpeg'), picture([129, 44, 0], 256, 'png', 0)])
  const { writeArrayBuffer } = await import('geotiff')
  const cover = Buffer.from(writeArrayBuffer(new Uint8Array(300 * 300).fill(KIND.built), { width: 300, height: 300 }))
  const asked = []
  const ask = async (url, { method, headers }) => {
    asked.push(url.href)
    if (method === 'HEAD') return new Response(null, { headers: { 'x-amz-meta-x-imagery-sources': 'srtm/N11E040.tif' } })
    if (url.hostname.startsWith('esa-worldcover')) {
      const [, from, to] = /bytes=(\d+)-(\d+)/.exec(headers.Range)
      return new Response(cover.subarray(Number(from), Number(to) + 1), { status: 206 })
    }
    if (url.hostname.startsWith('dataforgood')) return new Response('', { status: 404 })
    return new Response(url.pathname.includes('BlueMarble') ? marble : url.pathname.includes('VIIRS') ? lights : url.hostname.startsWith('tiles.maps') ? near : height)
  }
  return { ask, asked }
}

const outline = (id, half, x = 0) => ({ id, tags: { building: 'yes', height: '9' }, line: [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => toEarth(PLACE, x + a * half, b * half)) })
/** Twice a wood to the east, one of them with a clearing in its middle. */
const wood = (id, z, clearing) => {
  const square = (half) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => toEarth(PLACE, 1500 + a * half, z + b * half))
  return { id, tags: { natural: 'wood' }, rings: [{ role: 'outer', ring: square(600) }, ...(clearing ? [{ role: 'inner', ring: square(300) }] : [])] }
}
const shelf = shelfIn(join(work, 'places'))
const nearest = six[5]
let server
beforeAll(async () => {
  if (!INSTALLED && !process.env.CI) return
  for (const host of Object.values(HOSTS)) host.apart = 0 // nobody is asked, so nobody has to be spared
  server = await serverOf()
  await shelf.of(nearest.id, outlinedFor(nearest, [SITE])).words('osm', () => ({ read: '2026-12-31', things: [outline('way/1', 20), outline('way/2', 8, 60), wood('relation/1', 1500, true), wood('relation/2', -1500, false)] }))
}, 60_000)

test('bakes the six maps of a place and its own pack, each as the page can read it and with every credit', async () => {
  const tiles = tileShelf({ folder: shelf.tiles, ask: server.ask })
  let up = null
  for (const map of six) {
    const about = { shelf, sites: map.level === 6 ? [SITE] : [], size: SIZE }
    await gather(map, { ...about, tiles, ask: server.ask })
    const { files, faults } = await make(map, { from: await gather(map, { ...about, still: true }), up, size: SIZE })
    expect(faults).toEqual([])
    const [fine, light] = [files.fine, files.light].map((file) => open(file).told)
    expect(fine).toMatchObject({ id: map.id, level: map.level, half: map.half, lat: PLACE.lat, detail: 'fine' })
    expect(fine.parts.find(({ name }) => name === 'colour').width).toBe(SIZE)
    expect(light.parts.find(({ name }) => name === 'colour').width).toBe(SIZE / 2)
    expect(creditFaults(fine)).toEqual([])
    up = files.fine
    shelf.finish(files.fine)
  }
  expect(readFileSync(shelf.find('isle-6-fine')).equals(up)).toBe(true)
  // the roof is grey on the brown ground, and the lamps are lit
  const { part } = open(up)
  // the clearing in the one wood is as bright as the ground about it, and the middle of the other is not
  const dots = await sharp(part.get('colour')).removeAlpha().raw().toBuffer()
  const about = (x, up_) => {
    const [px, py] = [x, -up_].map((metres) => Math.round((metres / nearest.half + 1) * SIZE / 2))
    let sum = 0
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) sum += dots[((py + b) * SIZE + px + a) * 3] / 81
    return sum
  }
  const [open_, clearing, rim, full] = [about(2500, 1500), about(1500, 1500), about(1500, 1950), about(1500, -1500)]
  expect(Math.abs(clearing - open_)).toBeLessThan((open_ - rim) / 3)
  expect(open_ - full).toBeGreaterThan((open_ - rim) * 0.7)
  const lights = await sharp(part.get('lights')).removeAlpha().extractChannel(0).raw().toBuffer()
  expect(Math.max(...lights)).toBeGreaterThan(60)

  const layers = []
  for (const map of six.slice(3).reverse()) {
    const kept = shelf.of(map.id, spotOf(map), { still: true })
    layers.push({ map, height: await kept.numbers('height', Float32Array), cover: await kept.numbers('cover', Uint8Array) })
  }
  const site = open(makeSite(SITE, { maps: six.map(({ id }) => id), layers, surveys: ['heights-usgs'], osm: await shelf.of(nearest.id, outlinedFor(nearest, [SITE]), { still: true }).words('osm'), crowns: null })).told
  expect(creditFaults(site)).toEqual([])
}, 120_000)

test('makes the very same map and place of an estate whether or not it knows of the houses on it', async () => {
  const manor = { id: 'manor', ...PLACE, look: 0, width: 60, home: true, estate: [{ lat: PLACE.lat, lng: PLACE.lng, metres: 1000 }] }
  const about = { shelf, tiles: tileShelf({ folder: shelf.tiles, ask: server.ask }), ask: server.ask, size: SIZE }
  const from = await gather(nearest, { ...about, sites: [SITE], still: true })
  const street = { id: 'way/70', tags: { highway: 'residential' }, line: [[-1100, 200], [1100, 200]].map(([x, up]) => toEarth(PLACE, x, up)) }
  const beyond = outline('way/71', 20, 1300)
  const houses = [outline('way/72', 12, 300), { ...outline('way/73', 40, 340), tags: { leisure: 'garden' } }, { ...outline('way/74', 6, 380), tags: { leisure: 'swimming_pool' } }]
  const layers = [{ map: nearest, height: from.height, cover: from.cover }, ...await Promise.all(six.slice(0, 5).reverse().slice(0, 2).map(async (map) => {
    const kept = shelf.of(map.id, spotOf(map), { still: true })
    return { map, height: await kept.numbers('height', Float32Array), cover: await kept.numbers('cover', Uint8Array) }
  }))]
  const made = async (things, estates) => {
    const osm = { things }
    const { files } = await make(nearest, { from: { ...from, colour: from.colour.slice(), height: from.height.slice(), osm }, up: readFileSync(shelf.find('isle-5-fine')), size: SIZE, estates })
    return [files.fine, files.light, makeSite(manor, { maps: six.map(({ id }) => id), layers, surveys: ['heights-usgs'], osm, crowns: null, estates })].map((file) => Buffer.from(file).toString('base64'))
  }
  const known = await made([street, beyond, ...houses], [manor])
  expect(known).toEqual(await made([street, beyond], [manor]))
  const told = await made([street, beyond, ...houses], [])
  for (const [i, file] of told.entries()) expect(file).not.toBe(known[i])
}, 60_000)

test('makes maps and a place of an estate in which no clearing of the surveys can be read', async () => {
  const manor = { id: 'manor', ...PLACE, look: 0, width: 60, home: true, estate: [{ lat: PLACE.lat, lng: PLACE.lng, metres: 20_000 }] }
  const about = { shelf, tiles: tileShelf({ folder: shelf.tiles, ask: server.ask }), ask: server.ask, size: SIZE }
  const relief = async (file) => {
    const { told, part } = open(file)
    const { data, info } = await sharp(part.get('relief')).extractChannel(0).raw().toBuffer({ resolveWithObject: true })
    return { metres: Float32Array.from(data, (value) => (value / 255 - 0.5) * 2 * told.span), size: info.width }
  }
  /** How much lower the gardens stand than all else within a mile of the middle. */
  const pitIn = ({ metres, size }, half, isGarden) => {
    const sums = [0, 0, 0, 0]
    for (let i = 0; i < metres.length; i++) {
      const [x, z] = [i % size, Math.floor(i / size)]
      if (Math.hypot(((x + 0.5) / size - 0.5) * 2 * half, ((z + 0.5) / size - 0.5) * 2 * half) > 1600) continue
      const k = isGarden(x, z) ? 0 : 2
      sums[k] += metres[i]
      sums[k + 1]++
    }
    return sums[2] / sums[3] - sums[0] / sums[1]
  }
  /** Gardens of two dots by two, one to every six: about 200 metres across on the fifth map, and 50 on the sixth. */
  const isGarden = (x, z) => x % 6 < 2 && z % 6 < 2
  const crowns = new Uint8Array(2048 * 2048).map((_, i) => ((i % 2048) % 150 < 50 && Math.floor(i / 2048) % 150 < 50 ? 0 : 15 + 10 * chance(i % 2048, Math.floor(i / 2048))))
  const layersOf = (from, map) => [{ map, height: from.height, cover: from.cover }, ...six.slice(3, 5).reverse().map((each) => ({ map: each, height: new Float32Array(SIZE * SIZE).fill(300), cover: new Uint8Array(SIZE * SIZE).fill(KIND.trees) }))]
  for (const map of six.slice(3)) {
    const from = await gather(map, { ...about, sites: map.level === 6 ? [SITE] : [], still: true })
    const made = async (estates) => {
      const cover = from.cover.map((_, i) => (isGarden(i % SIZE, Math.floor(i / SIZE)) ? KIND.built : KIND.trees))
      const canopy = map.level === 6 ? cover.map((kind) => (kind === KIND.trees ? 20 : 0)) : undefined
      const { files } = await make(map, { from: { ...from, colour: from.colour.slice(), height: from.height.slice(), cover, canopy, osm: { things: [] } }, up: readFileSync(shelf.find(`isle-${map.level - 1}-fine`)), size: SIZE, estates })
      const lamps = await sharp(open(files.fine).part.get('lights')).extractChannel(0).raw().toBuffer({ resolveWithObject: true })
      return { pit: pitIn(await relief(files.fine), map.half, isGarden), lamps: pitIn({ metres: lamps.data, size: lamps.info.width }, map.half, (x, z) => isGarden(x * 2, z * 2)) }
    }
    const [told, kept] = [await made([]), await made([manor])]
    expect(Math.abs(told.lamps)).toBeGreaterThan(1)
    expect(Math.abs(kept.lamps)).toBeLessThan(0.5)
    if (map.level === 4) continue // no woods are raised there
    expect(told.pit).toBeGreaterThan(3)
    expect(Math.abs(kept.pit)).toBeLessThan(told.pit / 8)
    if (map.level < 6) continue
    // of the trees in its own pack, as many stand where there was a garden as anywhere else
    const shareIn = (estates) => {
      const { trees: packed } = JSON.parse(inflateRawSync(open(makeSite(manor, { maps: six.map(({ id }) => id), layers: layersOf(from, map), surveys: ['heights-usgs'], osm: { things: [] }, crowns, estates })).part.get('canopy')).toString())
      const trees = new Int16Array(Uint8Array.from(Buffer.from(packed, 'base64')).buffer)
      let within = 0
      for (let i = 0; i < trees.length; i += 6) if ((trees[i] / 10 + 1024) % 150 < 50 && (trees[i + 1] / 10 + 1024) % 150 < 50) within++
      return within / (trees.length / 6)
    }
    expect(shareIn([])).toBeLessThan(0.02)
    expect(shareIn([manor])).toBeGreaterThan(0.09) // a ninth of the ground is gardens
  }
}, 120_000)

test('gathers the trees of a place that is added to a map made long before', async () => {
  const [lat, lng] = toEarth(PLACE, 700, 0)
  const second = { ...SITE, id: 'isle-inn-2', lat, lng }
  const about = { shelf, tiles: tileShelf({ folder: shelf.tiles, ask: server.ask }), ask: server.ask, size: SIZE }
  await expect(gather(nearest, { ...about, sites: [SITE, second] })).rejects.toThrow('run "outlines" first')
  await shelf.of(nearest.id, outlinedFor(nearest, [SITE, second])).words('osm', () => ({ things: [] }))
  await expect(gather(nearest, { ...about, sites: [SITE, second], still: true })).rejects.toThrow('crowns')
  await gather(nearest, { ...about, sites: [SITE, second] })
  await gather(nearest, { ...about, sites: [SITE, second], still: true })
  expect(shelf.of(second.id, spotOf(second)).has('crowns')).toBe(true)
}, 60_000)

test('refuses a map whose pictures came blank', async () => {
  const blank = await serverOf({ sky: true })
  const elsewhere = shelfIn(join(work, 'blank'))
  const map = six[3]
  const from = await gather(map, { shelf: elsewhere, tiles: tileShelf({ folder: elsewhere.tiles, ask: blank.ask }), ask: blank.ask, size: SIZE })
  const { faults } = await make(map, { from, up: readFileSync(shelf.find('isle-3-fine')), size: SIZE })
  expect(faults.join()).toContain('blank')
}, 60_000)

/** What a map shows of lamps within so many metres of a spot, brightest first, out of 255. */
async function lampsBy(file, half, [x, up], reach) {
  const { data, info } = await sharp(open(file).part.get('lights')).removeAlpha().extractChannel(0).raw().toBuffer({ resolveWithObject: true })
  const step = (2 * half) / info.width
  return [...data].filter((_, i) => Math.hypot((i % info.width + 0.5) * step - half - x, half - (Math.floor(i / info.width) + 0.5) * step - up) < reach).sort((a, b) => b - a)
}

test('leaves no lamp of a building near a private home on a finished map, nor one that a nearer map has from a wider', async () => {
  const [lat, lng] = toEarth(PLACE, 500, 0)
  const home = { lat, lng }
  const wide = readFileSync(shelf.find('isle-2-fine'))
  const chain = async (homes) => {
    const brightest = []
    let up = wide
    // smaller squares than usual, so that a dot is much smaller than the quiet about a home even in so small a picture
    for (const [level, half] of [[3, 6000], [4, 5000], [5, 4000], [6, 3125]]) {
      const n = SIZE * SIZE
      const from = { source: 'sentinel2016', surveys: ['heights-usgs'], colour: new Uint8Array(n * 3).fill(120), height: new Float32Array(n).fill(300), cover: new Uint8Array(n).fill(KIND.built), lights: level === 3 ? Uint8Array.from({ length: n * 3 }, (_, i) => [200, 170, 60][i % 3]) : null }
      const { files } = await make({ ...PLACE, id: `home-${level}`, level, half }, { from, up, homes, size: SIZE, cloudy: 1 })
      up = files.fine
      brightest.push((await lampsBy(up, half, [500, 0], 350))[0])
    }
    return brightest
  }
  const [lit, quiet] = [await chain([]), await chain([home])]
  lit.forEach((value, i) => {
    expect(value).toBeGreaterThan(100)
    expect(quiet[i]).toBeLessThan(value / 2)
  })
  expect(Math.max(...quiet.slice(1))).toBeLessThan(50) // what is left is the wide glow, less and less of it
}, 60_000)

test('takes no finished map or place for one of today once a private home is added near it, or anything it was made from is another', async () => {
  await shelf.of(nearest.id, outlinedFor(nearest, [SITE])).words('osm', () => ({ things: [outline('way/1', 20)] }))
  const about = { shelf, sites: [SITE], size: SIZE, up: readFileSync(shelf.find('isle-5-fine')), homes: [], estates: [] }
  const today = async (map = nearest, more = {}) => shelf.isFrom('isle-6-fine', (await mapJob(map, { ...about, ...more })).mark)
  expect(await today()).toBe(false) // the one made above was not marked at all
  const { options, mark } = await mapJob(nearest, about)
  const { files } = await make(nearest, options)
  shelf.finish(files.fine, mark)
  expect(await today()).toBe(true)
  const [lat, lng] = toEarth(PLACE, 1500, 1500)
  const home = { lat, lng }
  expect(await today(nearest, { homes: [home] })).toBe(false)
  expect(await today(nearest, { homes: [{ lat: 60, lng: 10 }] })).toBe(true) // far away
  const manor = { ...PLACE, id: 'manor', home: true, estate: [{ lat, lng, metres: 400 }] }
  expect(await today(nearest, { estates: [manor] })).toBe(false)
  expect(await today(nearest, { estates: [{ ...manor, estate: [{ lat: 60, lng: 10, metres: 400 }] }] })).toBe(true)
  expect(await today({ ...nearest, mend: true })).toBe(false)
  expect(await today(nearest, { up: readFileSync(shelf.find('isle-4-fine')) })).toBe(false)
  expect(markOf(1)).not.toBe(markOf(2))
  shelf.finish(files.fine) // without its mark
  expect(await today()).toBe(false)

  await shelf.of(SITE.id, spotOf(SITE)).numbers('crowns', Uint8Array, async () => null)
  const site = async (more = {}, homes = []) => (await siteJob({ ...SITE, ...more }, { shelf, six, sites: [SITE], homes, estates: [] })).mark
  const first = await site()
  expect(await site()).toBe(first)
  const [beyond, past] = toEarth(PLACE, 1700, 1700)
  expect(await site({}, [{ lat: beyond, lng: past }])).toBe(first) // beyond all that a pack holds
  const [beside, by] = toEarth(PLACE, 900, 900)
  expect([await site({}, [{ lat: beside, lng: by }]), await site({ usual: 9 }), await site({ look: 91 })]).not.toContain(first)
}, 60_000)

it('counts every file that has a say in how a map looks', () => {
  const files = recipeFiles()
  const seen = new Set()
  const follow = (name) => {
    if (seen.has(name)) return
    seen.add(name)
    for (const [, next] of readFileSync(new URL(name, import.meta.url), 'utf8').matchAll(/^import .* from '(\.\/.*)'$/gm)) if (!/(faults|net|pieces|shelf)\.mjs$/.test(next)) follow(next)
  }
  for (const name of ['./make.mjs', './site.mjs']) follow(name)
  expect([...seen].filter((name) => !files.includes(name))).toEqual([])
  expect(seen.size).toBeGreaterThan(12)
})
