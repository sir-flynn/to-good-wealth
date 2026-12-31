// Open map tiles: fetched once, checked, kept on disk, and read at any latitude and longitude.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { get, kept } from './net.mjs'
import { sharp } from './sharp.mjs'

const RAD = Math.PI / 180
const web = {
  size: 256, width: (z) => 256 * 2 ** z, rows: (z) => 2 ** z,
  at(lat, lng, z) {
    const n = 256 * 2 ** z
    const s = Math.sin(Math.max(-85.05, Math.min(85.05, lat)) * RAD)
    return [((lng + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI) * n]
  },
}
const plate = {
  size: 512, width: (z) => 640 * 2 ** z, rows: (z) => Math.ceil((320 * 2 ** z) / 512),
  at: (lat, lng, z) => [((lng + 180) * 2 ** z) / 0.5625, ((90 - lat) * 2 ** z) / 0.5625],
}
const gibs = (layer, day, detail, ext) => (z, x, y) => `https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/${layer}/default/${day}${detail}/${z}/${y}/${x}.${ext}`
const eox = (layer) => (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/${layer}_3857/default/GoogleMapsCompatible/${z}/${y}/${x}.jpg`

/** `credit` is the id in sources.mjs, so that nothing is used that is not approved there. `folder` is its name on disk. */
export const TILES = {
  marble: { ...plate, folder: 'marble', ext: 'jpg', credit: 'blue-marble', url: gibs('BlueMarble_ShadedRelief_Bathymetry', '', '500m', 'jpeg') },
  lights: { ...plate, folder: 'lights', ext: 'png', credit: 'black-marble', url: gibs('VIIRS_Black_Marble', '2016-01-01/', '500m', 'png') },
  sentinel2016: { ...web, folder: 'sentinel', ext: 'jpg', credit: 'sentinel-2-2016', url: eox('s2cloudless') },
  sentinel2017: { ...web, folder: 'sentinel17', ext: 'jpg', credit: 'sentinel-2-2017', url: eox('s2cloudless-2017') },
  height: { ...web, folder: 'height', ext: 'png', url: (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png` },
}

/** Whose survey each height came from, by what the makers of the tiles call it. A new one stops the baker until its terms are read. */
const SURVEYS = [[/^etopo1\//, 'heights-etopo1'], [/^gmted\//, 'heights-usgs'], [/^srtm\//, 'heights-usgs'], [/^(ned|3dep)/, 'heights-usgs'], [/^eudem\//, 'heights-eudem'], [/^uk_lidar\//, 'heights-england'], [/^nrcan_cdem\//, 'heights-canada']]
export function surveysIn(told) {
  return [...new Set(told.split(',').map((name) => name.trim()).filter(Boolean).map((name) => SURVEYS.find(([fits]) => fits.test(name))?.[1] ?? fail(name)))]
}
function fail(name) {
  throw new Error(`its heights are from "${name}", whose terms nobody has read`)
}

/** The numbers of the tiles that a scatter of points falls on, with a dot's margin. */
export function tilesUnder({ at, size, width, rows }, z, points) {
  const n = width(z)
  const across = Math.ceil(n / size)
  const need = new Set()
  for (const [lat, lng] of points) {
    const [px, py] = at(lat, lng, z)
    for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      const x = Math.floor((((px + i) % n) + n) % n / size)
      need.add(x + across * Math.max(0, Math.min(rows(z) - 1, Math.floor((py + j) / size))))
    }
  }
  return [...need].map((id) => [id % across, Math.floor(id / across)])
}

const KINDS = { jpg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47] }
/** Gives a tile back if it is the sort of picture it should be, going by its first bytes before anything tries to read it, and of the right size. */
export async function checked(bytes, { ext, size }, what) {
  if (!KINDS[ext].every((byte, i) => bytes[i] === byte)) throw new Error(`${what} is not a ${ext}`)
  const { width, height } = await sharp(bytes).metadata() // read without unpacking it
  if (width !== size || height !== size) throw new Error(`${what} is ${width} by ${height}, not ${size} across`)
  return bytes
}

/** `folder` is where tiles are kept, `also` one to read from first and never write to. */
export function tileShelf({ folder, also, ask }) {
  async function raw(name, z, x, y) {
    const source = TILES[name]
    const path = join(source.folder, String(z), `${x}_${y}.${source.ext}`)
    if (also && existsSync(join(also, path))) return checked(readFileSync(join(also, path)), source, `${name} ${z}/${x}/${y}`)
    return kept(join(folder, path), async () => {
      const bytes = await get(source.url(z, x, y), { ask, most: 4 * 1024 * 1024 })
      return checked(bytes, source, `${name} ${z}/${x}/${y}`)
    })
  }
  /** Asked for apart from the tile, as many were fetched before anybody thought to. */
  const toldOf = async (z, x, y) => (await kept(join(folder, 'height', String(z), `${x}_${y}.from`), async () => {
    const heads = await get(TILES.height.url(z, x, y), { ask, method: 'HEAD', heads: true })
    return Buffer.from(heads.get('x-amz-meta-x-imagery-sources') || 'unknown')
  })).toString()
  /** The credits that the heights of a map call for. */
  async function surveys(z, points) {
    const list = tilesUnder(TILES.height, z, points)
    const all = new Set()
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (list.length) for (const credit of surveysIn(await toldOf(z, ...list.pop()))) all.add(credit)
    }))
    return [...all].sort()
  }
  async function bring(name, z, points) {
    const list = tilesUnder(TILES[name], z, points)
    let next = 0
    const tiles = new Map()
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (next < list.length) {
        const [x, y] = list[next++]
        tiles.set(`${x} ${y}`, await raw(name, z, x, y))
      }
    }))
    return tiles
  }
  /** Gives read(lat, lng), which fills and returns one small array: red, green and blue, or metres. */
  async function sampler(name, z, points) {
    const { size, width, rows, at } = TILES[name]
    const flat = name === 'height'
    const parts = flat ? 1 : 3
    const n = width(z)
    const tall = rows(z) * size
    const across = Math.ceil(n / size)
    const open = new Map()
    for (const [key, bytes] of await bring(name, z, points)) {
      const [x, y] = key.split(' ').map(Number)
      const dots = await sharp(bytes).removeAlpha().toColourspace('srgb').raw().toBuffer()
      open.set(x + across * y, flat ? metresOf(dots) : dots)
    }
    const out = [0, 0, 0]
    const dot = (x, y, k) => {
      const i = ((x % n) + n) % n
      const j = Math.max(0, Math.min(tall - 1, y))
      const tile = open.get(Math.floor(i / size) + across * Math.floor(j / size))
      return tile ? tile[((j % size) * size + (i % size)) * parts + k] : 0
    }
    return (lat, lng) => {
      const [px, py] = at(lat, lng, z)
      const x = Math.floor(px - 0.5)
      const y = Math.floor(py - 0.5)
      const u = px - 0.5 - x
      const v = py - 0.5 - y
      for (let k = 0; k < parts; k++) out[k] = (dot(x, y, k) * (1 - u) + dot(x + 1, y, k) * u) * (1 - v) + (dot(x, y + 1, k) * (1 - u) + dot(x + 1, y + 1, k) * u) * v
      return out
    }
  }
  return { bring, sampler, surveys }
}

function metresOf(dots) {
  const metres = new Float32Array(dots.length / 3)
  for (let i = 0; i < metres.length; i++) metres[i] = dots[i * 3] * 256 + dots[i * 3 + 1] + dots[i * 3 + 2] / 256 - 32768
  return metres
}
