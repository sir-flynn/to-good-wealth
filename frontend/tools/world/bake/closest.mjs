// The nearest map: the streets, roofs, greens and trees of a place laid over the picture from space, and its lamps lit.
import { drawn, penFor } from './drawing.mjs'
import { LIGHT, clamp, hills, soft } from './fields.mjs'
import { inEstate } from './estates.mjs'
import { hushed, withoutHomes } from './homes.mjs'

const COLOUR = {
  village: ['#5d7a3b', 0.12], field: ['#7c8a45', 0.12], course: ['#6e7a39', 0.3], park: ['#5f7a37', 0.4], heath: ['#6d5b4a', 0.2], rough: ['#6e7139', 0.6], vines: ['#5f6f35', 0.35], scrub: ['#5d6232', 0.35], wood: ['#3a4526', 0.5],
  reef: ['#8fa08a', 0], sand: ['#d9c9a0', 0.55], paved: ['#8d877e', 0.7], parking: ['#77716e', 0.7], fairway: ['#5f7a33', 0.9], tee: ['#6b9a42', 1], green: ['#719343', 1], bunker: ['#d9c9a0', 1], tennis: ['#5b8a5f', 0.7], pool: ['#58b6c4', 0.95],
}
const ROAD = { made: '#5f5a56', edge: '#7d7a70', track: '#a3937f' }
const ROOF = '#6b6664'
const ROOFED = 0.5 // the picture from space keeps half of each roof's own colour
const TREE = [0x3a, 0x46, 0x26].map((value) => LIGHT[value])

/**
 * Changes `out`, `water`, `lamp` and `height` in place. `found` is what sortOut gives, about the map's own middle, or null where
 * nothing may be drawn; `canopy` the height of the trees at each dot, or null; `homes` the private homes, as metres from the middle,
 * and `estates` the circles where every street is lit alike, as no house may say where the lamps are.
 */
export async function drawClosest({ size, half, out, water, lamp, height, found, canopy, homes = [], estates = [] }) {
  const step = (2 * half) / size
  const { k, points } = penFor(size, half)
  const plan = found && await drawPlan({ found: withoutHomes(found, homes), size, k, points, estates })
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const o = i * 3
    const X = (x + 0.5) * step - half
    const Z = (y + 0.5) * step - half
    // from space the squares are ten metres wide: finer grain is added between them
    const dry = 1 - water[i]
    const grain = 1 + (0.72 + 0.2 * hills(X / 19 + 7, Z / 19) + 0.2 * hills(X / 7, Z / 7) + 0.18 * hills(X / 3.1 + 40, Z / 3.1) - 1) * dry
    for (let c = 0; c < 3; c++) out[o + c] *= grain
    let built = false
    if (plan) {
      const share = plan.ground[i * 4 + 3] / 255 * dry
      built = plan.roofs[i * 4 + 3] > 128
      for (let c = 0; c < 3; c++) out[o + c] += (LIGHT[plan.ground[i * 4 + c]] - out[o + c]) * share
      const pool = plan.water[i * 4 + 3] / 255
      if (pool > 0) {
        for (let c = 0; c < 3; c++) out[o + c] += ([0.008, 0.016, 0.026][c] - out[o + c]) * pool * dry
        water[i] = Math.max(water[i], pool)
      }
      lamp[i] = clamp(lamp[i] * 0.5 + plan.lamps[i * 4 + 3] / 255) * (1 - water[i])
    }
    const tall = !built && canopy && water[i] < 0.5 && !hushed(homes, X, Z) ? canopy[i] : 0
    const wood = soft(2.5, 7, tall)
    const shade = 0.75 + 0.6 * hills(X / 11, Z / 11)
    // the tree's own green, as light or dark as the wood it stands in
    const here = clamp((out[o] + out[o + 1] * 2) / 3 / 0.055, 0.7, 2)
    for (let c = 0; c < 3; c++) out[o + c] += (TREE[c] * shade * here - out[o + c]) * wood * 0.75
    height[i] += tall
  }
}

async function drawPlan({ found, size, k, points, estates }) {
  const { buildings, water, areas, lines, streams } = found
  /** An outline with what is cut out of it: a courtyard, an island, or a clearing in a wood. */
  const whole = (rings, extra = '') => `<path fill-rule="evenodd" ${extra} d="${rings.map((ring) => `M${points(ring)}Z`).join('')}"/>`
  const stroke = (line, width, colour) => `<polyline points="${points(line)}" stroke="${colour}" stroke-width="${Math.max(0.6, width * k).toFixed(2)}"/>`
  const greens = Object.entries(COLOUR).map(([kind, [colour, share]]) => (areas[kind] ?? []).map((rings) => whole(rings, `fill="${colour}" fill-opacity="${share}"`)).join('')).join('')
  const made = lines.filter(([width]) => width > 2.5)
  const roads = made.map(([width, , ...line]) => stroke(line, width + 2, ROAD.edge)).join('') + lines.map(([width, , ...line]) => stroke(line, width, width > 3 ? ROAD.made : ROAD.track)).join('')
  const roofs = (share) => `<g fill="${ROOF}" fill-opacity="${share}">${buildings.map(({ ring, yards }) => whole([ring, ...yards])).join('')}</g>`
  const lakes = water.map((rings) => whole(rings)).join('')
  const brooks = streams.map(([width, ...line]) => stroke(line, width, '#fff')).join('')
  const pen = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'
  return {
    ground: await drawn(size, `${greens}<g ${pen}>${roads}</g>${roofs(ROOFED)}`),
    roofs: await drawn(size, roofs(1)),
    water: await drawn(size, `<g fill="#fff">${lakes}</g><g ${pen}>${brooks}</g>`),
    lamps: await drawn(size, lampsOf(found, k, size, estates), '<filter id="b" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="3"/></filter>'),
  }
}

const mark = (x, z, k, size, radius, share) => `<circle cx="${(x * k + size / 2).toFixed(1)}" cy="${(z * k + size / 2).toFixed(1)}" r="${radius}" fill="#fff" fill-opacity="${share}"/>`
/** One light to a house and one to every 45 metres of street that has houses. In a city each is fainter, or the whole would be white. */
function lampsOf({ buildings, lines }, k, size, estates) {
  const cell = 120
  const crowd = new Map()
  const key = (x, z) => `${Math.floor(x / cell)} ${Math.floor(z / cell)}`
  for (const { ring: [x, z] } of buildings) crowd.set(key(x, z), (crowd.get(key(x, z)) ?? 0) + 1)
  const near = (x, z) => {
    let sum = 0
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) sum += crowd.get(key(x + i * cell, z + j * cell)) ?? 0
    return sum
  }
  const dots = buildings.map(({ ring }) => mark(ring[0], ring[1], k, size, ring.length > 26 ? 3 : 2, (0.9 / Math.max(1, near(ring[0], ring[1]) / 60)).toFixed(2)))
  for (const [width, , ...line] of lines) {
    if (width < 5 || width > 22) continue
    let along = 0
    for (let i = 2; i < line.length; i += 2) {
      const [ax, az, bx, bz] = line.slice(i - 2, i + 2)
      const length = Math.hypot(bx - ax, bz - az)
      for (; along < length; along += 45) {
        const x = ax + ((bx - ax) * along) / length
        const z = az + ((bz - az) * along) / length
        if (inEstate(estates, x, z)) {
          dots.push(mark(x, z, k, size, 2, 0.9))
          continue
        }
        const lit = near(x, z)
        if (lit || width >= 9) dots.push(mark(x, z, k, size, 1.5, lit ? 0.6 : 0.35))
      }
      along -= length
    }
  }
  return `<g filter="url(#b)">${dots.join('')}</g>${dots.join('')}`
}
