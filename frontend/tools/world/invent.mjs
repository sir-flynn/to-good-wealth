// Paints the invented land in world/test, the only maps kept in git, so that the world can be tested without the real ones:
//   node tools/world/invent.mjs     (needs "npx playwright install chromium-headless-shell" once, whose browser packs the pictures)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { addSources, named, packHeights, packMap, packSite } from './pack.mjs'

const OUT = fileURLToPath(new URL('../../world/test', import.meta.url))
const R = 6_384_000
const RAD = Math.PI / 180
const MIDDLE = { lat: 12.5, lng: -38.25, turn: 0 } // open sea, half way from Africa to Brazil
const HALVES = [2.1e7, 3_200_000, 800_000, 200_000, 50_000, 12_500, 3125]
const STEEP = [26, 14, 9, 5, 3.2, 2.4, 1.1]
const STEPS = [12, 6, 4, 2, 1, 0.5, 0.2]
const SIZES = { fine: { world: 512, map: 256, grid: 64 }, light: { world: 256, map: 128, grid: 64 } }

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [soft(0, 1, x - i), soft(0, 1, y - j)]
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}

/** Metres above the sea at so many metres east and north of the middle: a round island with hills, and others far off. */
function height(x, y) {
  const far = Math.hypot(x, y)
  const island = 900 * soft(70_000, 15_000, far + 18_000 * noise(x / 25_000, y / 25_000)) * (0.25 + 0.75 * noise(x / 9000 + 7, y / 9000))
  const others = 2600 * soft(0.62, 0.9, noise(x / 2.4e6 + 40, y / 2.4e6 + 40)) * soft(4e5, 9e5, far)
  const fine = 14 * noise(x / 700, y / 700) * soft(0, 60, island + others)
  const ground = Math.max(island, others) + fine
  return ground > 3 ? 40 + (ground - 40) * soft(300, 1500, far) : -400 * noise(x / 3e5, y / 3e5) - 5 // level where the house stands
}

/** East and north of the middle, along the shortest way over the globe. */
function local(lat, lng) {
  const [a, b, o] = [MIDDLE.lat * RAD, lat * RAD, (lng - MIDDLE.lng) * RAD]
  const c = Math.acos(clamp(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(o), -1, 1))
  const bearing = Math.atan2(Math.sin(o) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(o))
  return [Math.sin(bearing) * c * R, Math.cos(bearing) * c * R]
}

function paint(level, width, tall, where) {
  const pictures = Object.fromEntries(['colour', 'water', 'lights'].map((name) => [name, new Uint8ClampedArray(width * tall * 4).fill(255)]))
  const heights = new Float32Array(width * tall)
  for (let j = 0; j < tall; j++) {
    for (let i = 0; i < width; i++) {
      const [x, y] = where((i + 0.5) / width, (j + 0.5) / tall)
      const k = j * width + i
      const h = height(x, y)
      const sea = h < 0
      heights[k] = Math.max(0, h)
      const tone = 0.85 + 0.3 * noise(x / HALVES[level] * 40, y / HALVES[level] * 40)
      const land = [70 + h / 12, 92 + h / 22, 48 + h / 16]
      const colour = sea ? [8, 26 + (h + 400) / 12, 52 + (h + 400) / 9] : h < 14 ? [176, 160, 120] : land.map((v) => v * tone)
      const lamps = sea ? 0 : 190 * soft(2600, 300, Math.hypot(x, y)) * soft(0.45, 0.8, noise(x / 60, y / 60)) + 160 * soft(30_000, 4000, Math.hypot(x - 22_000, y))
      colour.forEach((v, c) => { pictures.colour[k * 4 + c] = v })
      for (let c = 0; c < 3; c++) {
        pictures.water[k * 4 + c] = sea ? 255 : 0
        pictures.lights[k * 4 + c] = lamps
      }
    }
  }
  return { pictures, heights }
}

/** Splits the heights into a coarse grid, kept exactly, and a picture of what that leaves out. */
function shape(heights, width, tall, across, step) {
  const down = tall * across / width
  const by = width / across
  const low = new Float32Array(across * down)
  for (let k = 0; k < heights.length; k++) low[Math.floor(Math.floor(k / width) / by) * across + Math.floor((k % width) / by)] += heights[k] / by / by
  const at = (x, y) => {
    const [u, v] = [clamp(x, 0, across - 1.001), clamp(y, 0, down - 1.001)]
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const read = (a, b) => Math.round(low[b * across + a] / step) * step
    return (read(i, j) * (1 - u + i) + read(i + 1, j) * (u - i)) * (1 - v + j) + (read(i, j + 1) * (1 - u + i) + read(i + 1, j + 1) * (u - i)) * (v - j)
  }
  const rest = Float32Array.from(heights, (h, k) => h - at((k % width + 0.5) / by - 0.5, (Math.floor(k / width) + 0.5) / by - 0.5))
  const span = Math.max(step, rest.reduce((most, value) => Math.max(most, Math.abs(value)), 0))
  const relief = new Uint8ClampedArray(width * tall * 4).fill(255)
  rest.forEach((value, k) => relief.fill(clamp(value / span * 0.5 + 0.5) * 255, k * 4, k * 4 + 3))
  return { land: packHeights(low, [across, down], step), relief, span }
}

const cloudy = (width, tall) => {
  const picture = new Uint8ClampedArray(width * tall * 4).fill(255)
  for (let k = 0; k < width * tall; k++) picture.fill(255 * soft(0.55, 0.85, noise((k % width) / 22, Math.floor(k / width) / 11)), k * 4, k * 4 + 3)
  return picture
}

/** A lane past the house: five metres wide and no part of a car park, then the points it runs through. */
const ROAD = [5, 0]
const LANE = [[-300, 40], [-40, 30], [90, 48], [400, 90]]

/** A house, its neighbours, a pond, a lane and some trees, in the same form as a real place. */
function place() {
  const box = (x, z, w, d) => [x - w, z - d, x + w, z - d, x + w, z + d, x - w, z + d]
  const steps = [0, 20, 45, 80, 130, 200, 320, 500, 800, 1300, 2100, 3400, 5500, 9000, 14_000]
  const lines = [...steps.slice(1).reverse().map((v) => -v), ...steps]
  const heights = lines.flatMap((z) => lines.map((x) => Math.round(Math.max(-5, height(x, -z) - 40) * 20)))
  const trees = Array.from({ length: 160 }, (_, i) => {
    const [turn, far] = [i * 2.4, 45 + i * 3]
    return [Math.cos(turn) * far, Math.sin(turn) * far, 0, 7 + (i % 5) * 2, 2.5 + (i % 3), 0.4].map((v, k) => Math.round(v * [10, 10, 20, 20, 50, 100][k]))
  }).flat()
  const base64 = (numbers) => Buffer.from(new Int16Array(numbers).buffer).toString('base64')
  return packSite({
    id: 'invented-house', maps: ['world', ...HALVES.slice(1).map((_, i) => `invented-${i + 1}`)], ...MIDDLE,
    layers: {
      osm: { sources: ['invented'], data: { buildings: [box(0, 0, 22, 9), box(60, 25, 6, 5), box(82, 32, 5, 6)], water: [[box(-70, 60, 24, 14)]], areas: { wood: [box(-160, -90, 60, 40)] }, lines: [[...ROAD, ...LANE.flat()]], hedges: [[-30, 20, 30, 20]] } },
      survey: { sources: ['invented'], data: { datum: 40, cx: lines, cz: lines, h: base64(heights), trees: base64(trees), buildings: [[0, 0, 13, 9, 0], [0, 0, 7, 4, 0], [0, 0, 7, 4, 1]], water: [-0.6] } },
    },
  })
}

const browser = await chromium.launch()
const page = await browser.newPage()
/** Packs dots as WebP, which Node cannot do by itself. */
async function webp(dots, width, tall) {
  const packed = await page.evaluate(async ({ dots, width, tall }) => {
    const canvas = new OffscreenCanvas(width, tall)
    canvas.getContext('2d', { alpha: false }).putImageData(new ImageData(Uint8ClampedArray.from(atob(dots), (c) => c.charCodeAt(0)), width, tall), 0, 0)
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.8 })).arrayBuffer())
    return btoa(String.fromCharCode(...bytes))
  }, { dots: Buffer.from(dots.buffer).toString('base64'), width, tall })
  return plain(Buffer.from(packed, 'base64'))
}

/** The browser wraps its picture in one that may carry extras, which the game does not take. Only the picture itself is kept. */
function plain(file) {
  for (let at = 12; at < file.length; ) {
    const size = file.readUInt32LE(at + 4)
    const end = at + 8 + size + (size % 2)
    if (file.toString('latin1', at, at + 4) === 'VP8 ') {
      const start = Buffer.from('RIFF....WEBP')
      start.writeUInt32LE(4 + end - at, 4)
      return Buffer.concat([start, file.subarray(at, end)])
    }
    at = end
  }
  throw new Error('The browser packed a picture in a way that is not known')
}

try {
  const files = [place()]
  for (const [detail, sizes] of Object.entries(SIZES)) {
    for (const [level, half] of HALVES.entries()) {
      const width = level ? sizes.map : sizes.world
      const tall = level ? width : width / 2
      const { pictures, heights } = paint(level, width, tall, level
        ? (u, v) => [(u * 2 - 1) * half, (1 - v * 2) * half]
        : (u, v) => local(90 - v * 180, u * 360 - 180))
      const { land, relief, span } = shape(heights, width, tall, sizes.grid, STEPS[level])
      const all = { ...pictures, relief, ...(level ? {} : { cloud: cloudy(width, tall) }) }
      const packed = {}
      for (const [name, dots] of Object.entries(all)) packed[name] = await webp(dots, width, tall)
      files.push(packMap({ id: level ? `invented-${level}` : 'world', detail, level, half, ...(level ? MIDDLE : { lat: 0, lng: 0, turn: 0 }), steep: STEEP[level], span: +span.toFixed(3), sources: ['invented'], pictures: packed, land }))
    }
  }
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })
  let size = 0
  for (const { name, bytes } of files.map(named)) {
    writeFileSync(join(OUT, name), bytes)
    size += bytes.length
  }
  addSources(['invented'], { all: '2026-12-31' })
  console.log(`${files.length} files, ${size} bytes`)
} finally {
  await browser.close()
}
