// Makes the pictures from space match one another: each level takes its light from the one round it, water is told from land, and
// towns are lit. The numbers are the approved mock-up's, except where a kind of country it never showed needed its own.
import { KIND } from './cover.mjs'
import { inEstate, quietShare } from './estates.mjs'
import { LIGHT, blur, clamp, hills, reader, smaller, soft } from './fields.mjs'
import { outOf } from './homes.mjs'

const ICE = [LIGHT[226], LIGHT[233], LIGHT[240]]
const LAKE = [0.011, 0.022, 0.042]
/** Some surveys show the sea beside a cliff as high as this. Only on the nearest maps, as on wider ones a great river climbs so far inland. */
export const shoreOn = (half) => (half <= 12_500 ? 80 : 25)
const LAGOON = [[0.02, 0.15, 0.2], [0.045, 0.27, 0.28], [0.17, 0.44, 0.4]] // from deep to a hand's breadth over sand

/** Sea in one manner everywhere: how light it is tells how deep. */
export const sea = (r, g, b) => {
  const d = clamp((0.25 * r + 0.75 * g) * 9) ** 0.62
  return [0.006 + 0.05 * d * d, 0.012 + 0.17 * d ** 1.5, 0.045 + 0.24 * d]
}
const lagoon = (g, k) => {
  const [deep, mid, sand] = LAGOON.map((colour) => colour[k])
  return deep + (mid - deep) * clamp((g - 70) / 90) + (sand - mid) * clamp((g - 160) / 80)
}
export const glow = (lights, i) => clamp((lights[i * 3] * 0.6 + lights[i * 3 + 1] * 0.4 - lights[i * 3 + 2] * 0.72 - 9) / 105) ** 0.8

/** Holds bright sand back from turning white, and leaves snow and everything darker as they are. Changes the dot at `o`. */
export function calm(out, o) {
  const top = Math.max(out[o], out[o + 1], out[o + 2])
  if (top <= 0.42) return
  const warm = soft(0.98, 1.12, out[o] / (out[o + 2] + 0.01))
  const k = 1 + ((0.42 + 0.26 * (1 - Math.exp((0.42 - top) / 0.26))) / top - 1) * warm
  for (let c = 0; c < 3; c++) out[o + c] *= k
}

/** The widest level, from NASA's picture. `charted` is how much of each dot is sea by the drawn coast, 0 to 255. */
export function gradeWide({ colour, lights, charted, size, latitude }) {
  const n = size * size
  const out = new Float32Array(n * 3)
  const water = new Float32Array(n)
  const lamp = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2]]
    water[i] = soft(1.02, 1.3, (b + 6) / (Math.max(r, g * 0.92) + 6)) * soft(-10, 12, b - r + 6) * (r > 120 ? 0 : 1)
    for (let k = 0; k < 3; k++) out[i * 3 + k] = LIGHT[colour[i * 3 + k]] * 1.45
    if (water[i] >= 0.5) continue
    const light = (out[i * 3] + out[i * 3 + 1] * 2 + out[i * 3 + 2]) / 4
    for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.min(0.92, light + (out[i * 3 + k] - light) * 0.86 + 0.006)
    calm(out, i * 3)
  }
  drawCoast(out, water, charted, size)
  for (let i = 0; i < n; i++) {
    lamp[i] = glow(lights, i)
    if (water[i] <= 0.5) continue
    const lat = Math.abs(latitude(i % size, Math.floor(i / size)))
    const ice = lat > 72 ? soft(72, 82, lat) : 0
    const inland = 1 - soft(5, 70, charted[i])
    sea(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]).forEach((open, k) => {
      const value = open + (LAKE[k] - open) * inland // a lake is as dark here as on the levels within
      out[i * 3 + k] = value + (ICE[k] - value) * ice
    })
    water[i] *= 1 - ice
  }
  return { out, water, lamp }
}

/** The drawn coast in place of the one the colours suggest. Lakes stay where there are dots enough to see them. */
function drawCoast(out, water, charted, size) {
  const n = size * size
  const lakes = blur(water, size, 1, 1)
  const [land, wet] = [false, true].map((isSea) => {
    const near = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      if (!(isSea ? water[i] > 0.6 && charted[i] > 200 : water[i] < 0.3 && charted[i] < 60)) continue
      for (let k = 0; k < 3; k++) near[i * 4 + k] = out[i * 3 + k]
      near[i * 4 + 3] = 1
    }
    return blur(near, size, 4, 3)
  })
  for (let i = 0; i < n; i++) {
    const share = charted[i] / 255
    const lake = share < 0.5 ? soft(0.5, 0.8, lakes[i]) : 0
    const now = Math.max(share, lake)
    if (water[i] > 0.5 !== now > 0.5 || (share > 0.05 && share < 0.95)) {
      const from = now > 0.5 ? wet : land
      const weight = from[i * 4 + 3]
      for (let k = 0; k < 3; k++) {
        if (weight > 0.004) out[i * 3 + k] = from[i * 4 + k] / weight
        else if (now <= 0.5) out[i * 3 + k] = [0.09, 0.11, 0.05][k]
      }
    }
    if (lake > 0.5) for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.max(out[i * 3 + k], [0.02, 0.035, 0.03][k])
    water[i] = now
  }
  water.set(blur(water, size, 1, 1))
}

/** Ground as light and warm as the approved hotel's. Bare and dry country is light already, and keeps more of its own colour. */
export function ground(r, g, b) {
  const [R, G, B] = [LIGHT[r], LIGHT[g], LIGHT[b]]
  const dry = soft(1.12, 1.5, (r + 4) / (g + 4)) * soft(60, 130, r)
  const green = [0.865 * R + 1.72 * G, -0.28 * R + 2.62 * G, 0.2 * G + 1.1 * B + 0.004]
  const sand = [1.32 * R, 0.16 * R + 1.12 * G, 1.22 * B + 0.004]
  const out = green.map((value, k) => Math.max(0, value + (sand[k] - value) * dry))
  const top = Math.max(...out)
  if (top > 0.5) {
    const k = (0.5 + (top - 0.5) * 0.45) / top
    out[0] *= k
    out[1] *= k
    out[2] = out[2] * k + (top - 0.5) * 0.35 * (1 - dry)
  }
  return out
}

/** How much of a town an estate counts as, where nothing may tell one part of it from another. */
const EVEN = 0.1

/**
 * Levels 2 to 6. `up` reads the level round this one at a dot of this one: up.colour(x, y, k), up.water(x, y), up.lamp(x, y).
 * `cloudy` says that pale water may be cloud, and not a lagoon.
 * `cover` is what the ground is covered with, where it is known, and `charted` the drawn coast for level 2, which tells a great lake from the sea.
 * `homes` are private homes, in metres from the middle: no lamp tells of a building near one, only of the glow round it. All over `estates` the
 * light is even, and as strong as it is about there on the level round this one, which may not have been even itself.
 */
export function gradeNear({ level, half, colour, height, cover, charted, lights, up, size, cloudy = false, homes = [], estates = [] }) {
  const n = size * size
  const step = (2 * half) / size
  const out = new Float32Array(n * 3)
  const lamp = new Float32Array(n)
  const { water, salt } = findWater({ level, colour, height, cover, charted, step, size })
  const [metresAt, farAt] = [(at) => (at + 0.5) * step - half, (x, y) => (lights ? glow(lights, y * size + x) : up.lamp(x, y))]
  let [sum, count] = [0, 0]
  if (estates.length) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (inEstate(estates, metresAt(x), metresAt(y))) {
    sum += farAt(x, y)
    count++
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const [r, g, b] = [colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2]]
    const o = ground(r, g, b)
    if (water[i] > 0) {
      const wet = LAKE.slice()
      if (salt[i] > 0) {
        const share = up.water(x, y)
        // over sand and coral the light comes back from the bottom
        const shallow = level > 2 && !cloudy ? soft(52, 150, g) * soft(0.95, 1.15, (g + 1) / (r + 1)) : 0
        for (let k = 0; k < 3; k++) {
          const open = up.colour(x, y, k) * share + [0.03, 0.09, 0.17][k] * (1 - share)
          wet[k] += (open + (lagoon(g, k) - open) * shallow - wet[k]) * salt[i]
        }
      }
      for (let k = 0; k < 3; k++) o[k] += (wet[k] - o[k]) * water[i]
    }
    out.set(o, i * 3)
    const most = Math.max(r, g, b)
    const grey = soft(66, 120, most) * (1 - soft(0.16, 0.34, (most - Math.min(r, g, b)) / (most + 1)))
    const [X, Z] = [metresAt(x), metresAt(y)]
    const even = inEstate(estates, X, Z)
    const town = (even ? EVEN : (cover ? (cover[i] === KIND.built ? 0.35 + 0.65 * grey : 0) : grey) * (1 - water[i])) * outOf(homes, X, Z)
    const far = even ? sum / count : farAt(x, y)
    lamp[i] = far * (level < 3 ? 1 : level === 3 ? 0.42 + 1.1 * town : 0.3 + 1.6 * town)
  }
  sameLight({ level, out, water, up, size })
  for (let i = 0; i < n; i++) if (water[i] > 0.5 && salt[i] > 0.5 && height[i] < shoreOn(half)) height[i] = 0
  return { out, water, lamp }
}

function findWater({ level, colour, height, cover, charted, step, size }) {
  const n = size * size
  const raw = new Float32Array(n)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    if (cover) {
      raw[i] = cover[i] === KIND.water || (cover[i] === KIND.none && height[i] < 12) ? 1 : 0
      continue
    }
    const [r, g, b] = [colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2]]
    const [px, py] = [clamp(x, 1, size - 2), clamp(y, 1, size - 2)]
    const slope = Math.hypot(height[py * size + px + 1] - height[py * size + px - 1], height[(py + 1) * size + px] - height[(py - 1) * size + px]) / 2 / step
    const blue = soft(1, 1.22, (b + 1) / (g + 1)) * soft(1, 1.35, (b + 1) / (r + 1)) * (1 - soft(75, 95, Math.max(r, g)))
    raw[i] = height[i] <= 2 ? Math.max(blue, soft(2, 0.5, height[i])) : blue * (1 - soft(level < 4 ? 0.06 : 0.03, level < 4 ? 0.16 : 0.1, slope))
    if (charted && charted[i] > 128 && height[i] < 5 && !(g > r * 1.1 && g > b * 1.12)) raw[i] = 1
  }
  const water = blur(raw, size, 1, 1).map((value) => soft(0.42, 0.68, value))
  return { water, salt: level < 3 ? seaIn(water, charted, size) : saltIn(water, height, size, shoreOn((step * size) / 2)) }
}

/** On a wide map the drawn coast says what is sea. The beds of some great lakes lie lower than it, so heights would not do. Without a coast all water is. */
function seaIn(water, charted, size) {
  const open = charted && blur(Float32Array.from(charted, (value) => value / 255), size, 1, 3)
  return Float32Array.from(water, (value, i) => (value > 0 ? (open ? soft(0.05, 0.3, open[i]) : 1) : 0))
}

/** Salt water is what is low and wide, and whatever wide water joins it, as old surveys show a shore at low tide as standing metres high. */
export function saltIn(water, height, size, shore = 25) {
  const few = Math.min(256, size)
  const k = size / few
  const wet = smaller(water, size, few)
  const up = smaller(height, size, few)
  const low = smaller(Float32Array.from(water, (value, i) => (value > 0.5 && height[i] <= 1.5 ? 1 : 0)), size, few)
  const salt = Float32Array.from(low, (value) => (value > 0.6 ? 1 : 0))
  const next = [...salt.keys()].filter((i) => salt[i])
  while (next.length) {
    const i = next.pop()
    const x = i % few
    for (const j of [x > 0 ? i - 1 : -1, x < few - 1 ? i + 1 : -1, i - few, i + few]) {
      if (j < 0 || j >= salt.length || salt[j] || wet[j] < 0.6 || up[j] > shore) continue
      salt[j] = 1
      next.push(j)
    }
  }
  const at = reader(blur(salt, few, 1, 2), few, few)
  return Float32Array.from(water, (value, i) => (value > 0 && height[i] < 90 ? soft(0.004, 0.2, at(((i % size) + 0.5) / k - 0.5, (Math.floor(i / size) + 0.5) / k - 0.5)) : 0))
}

/** The same light as the level round it, wholly so at the rim and less towards the middle. */
function sameLight({ level, out, water, up, size }) {
  const few = Math.min(64, size)
  const k = size / few
  const mine = blur(smaller(out, size, few, 3), few, 3, 3)
  const theirs = new Float32Array(few * few * 3)
  for (let y = 0; y < few; y++) for (let x = 0; x < few; x++) for (let c = 0; c < 3; c++) {
    let sum = 0
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) sum += up.colour((x + (a + 0.5) / 4) * k - 0.5, (y + (b + 0.5) / 4) * k - 0.5, c)
    theirs[(y * few + x) * 3 + c] = sum / 16
  }
  const wanted = blur(theirs, few, 3, 3)
  const fit = reader(Float32Array.from(mine, (value, i) => clamp(wanted[i] / Math.max(0.004, value), 0.45, 2.2)), few, few, 3)
  const least = level === 2 ? 0.25 : 0.35
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    if (water[i] > 0.9) continue
    const rim = Math.max(Math.abs((x / size) * 2 - 1), Math.abs((y / size) * 2 - 1))
    const weight = (least + (1 - least) * soft(0.45, 0.97, rim)) * (1 - water[i])
    for (let c = 0; c < 3; c++) out[i * 3 + c] *= fit((x + 0.5) / k - 0.5, (y + 0.5) / k - 0.5, c) ** weight
    calm(out, i * 3)
  }
}

/** A great city by night keeps dark between its lamps, instead of being one bright field. A village keeps all its light. The nearer, the more: from afar it should glow. Changes `lamp`. */
const SPARE = { 4: 0.2, 5: 0.4, 6: 0.55 }
export function spareLamps(lamp, size, level) {
  if (!SPARE[level]) return
  const few = Math.min(64, size)
  const k = size / few
  const crowd = reader(blur(smaller(lamp, size, few), few, 1, 2), few, few)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const lit = crowd((x + 0.5) / k - 0.5, (y + 0.5) / k - 0.5)
    const i = y * size + x
    if (lit > 0.2) lamp[i] *= (0.2 / lit) ** SPARE[level]
  }
}

/**
 * Woods stand up a little, where the map is too wide for a survey of its trees. The trees of a street do not: one by one they are
 * only specks at this distance, and a city of them takes as much room in its file as mountains. The tops of a wood roll
 * from tree to tree: a sum on the number of each dot once drew slanting lines across every wood. A clearing may be somebody's house and
 * garden, so about the private `homes` and all over the `estates` the woods stand evenly, as quietShare has it.
 */
export function raiseWoods({ out, water, height, cover, metres, half, homes = [], estates = [] }) {
  const trees = Float32Array.from(height, (_, i) => (cover ? (cover[i] === KIND.trees ? 1 : 0) : 1 - soft(0.05, 0.1, out[i * 3 + 1])))
  const size = Math.sqrt(height.length)
  const round = blur(trees, size, 1, 1)
  const own = Float32Array.from(trees, (tree, i) => tree * soft(0.35, 0.75, round[i]))
  const quiet = quietShare(trees, { size, half, homes, estates, own })
  for (let i = 0; i < height.length; i++) {
    const wood = quiet?.[i] >= 0 ? quiet[i] : own[i]
    height[i] += wood * (1 - water[i]) * metres * (0.6 + 0.8 * hills((i % size) / 2.3, Math.floor(i / size) / 2.3))
  }
}
