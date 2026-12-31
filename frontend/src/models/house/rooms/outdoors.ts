import { Matrix4, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { seeded } from '../../sculpt/random'
import { grassTuft, olive, rosette } from '../../kit/plants/garden'
import { cushion as pillowCloth, gravel, pool } from '../finishes'
import * as F from './finishes'
import { slats } from './ground'
import { times, WARM } from './pieces/lamps'
import { diningChair, throwOver } from './pieces/seats'
import { bowl, mug, pile, vase } from './pieces/things'
import type { Setting } from './setting'

const PAVING = 0.363
const WATER = 0.3015

/** The masses of the house, which keep light from the terrace. */
function masses(r: Setting): void {
  r.shade([-5.7, 2.35], [1.39, 1.62], [-4.7, -1.15])
  r.shade([-6.15, 2.35], [2.53, 2.68], [-4.9, -0.72])
  r.shade([2.2, 6.5], [1.39, 1.54], [-4.9, -1.25])
  r.shade([2.35, 2.72], [-0.2, 3], [-4.95, -1.35])
  r.shade([-3, -2.62], [0.3, 1.4], [-4.7, -1.9])
}

function lounger(r: Setting, { towel, used }: { towel: Finish; used?: boolean }): void {
  const frame = F.honeyPlain
  for (const x of [-0.33, 0.29]) r.box([x, x + 0.04], [0.2, 0.26], [-0.95, 1.0], frame)
  for (const x of [-0.33, 0.27]) for (const z of [-0.8, 0.86]) r.box([x, x + 0.06], [0, 0.2], [z, z + 0.05], frame)
  if (r.soft) for (let i = 0; i < 9; i++) r.box([-0.29, 0.29], [0.22, 0.245], [-0.2 + i * 0.13, -0.11 + i * 0.13], frame, { shade: false, bevel: 0 })
  r.box([-0.33, 0.33], [0.265, 0.36], [-0.2, 1.0], F.ivory, { bevel: 0.03 })
  const back = new Matrix4().makeRotationX(0.62).setPosition(0, 0.29, -0.2)
  r.within(back, () => {
    r.box([-0.33, 0.33], [-0.02, 0.075], [-0.76, 0.02], F.ivory, { bevel: 0.03 })
    r.box([-0.3, 0.3], [-0.055, -0.02], [-0.76, 0], frame, { bevel: 0 })
    r.cushion([0, 0.115, -0.58], [0.5, 0.12, 0.26], pillowCloth)
    if (!used) r.cloth(4, 6, (u, v) => new Vector3((u - 0.5) * 0.44, 0.082 + 0.004 * Math.sin(u * 9), -0.42 + v * 0.46), towel, true)
  })
  if (!used) return r.cloth(4, 8, (u, v) => new Vector3((u - 0.5) * 0.44, 0.368 + 0.003 * Math.sin(u * 9), -0.14 + v * 0.98), towel, true)
  throwOver(r, [0.05, 0.362, 0.4], 0.46, 0.9, towel, 0.6)
  r.close(() => {
    // a book left open, face up
    r.inside(-0.02, 0.4, 0.02, () => {
      for (const side of [-1, 1]) r.within(new Matrix4().makeRotationZ(side * 0.16), () => { r.box([side > 0 ? 0 : -0.13, side > 0 ? 0.13 : 0], [0, 0.012], [-0.09, 0.09], F.paper, { shade: false, bevel: 0 }) })
      r.box([-0.14, 0.14], [-0.016, -0.008], [-0.095, 0.095], F.clay, { shade: false, bevel: 0 })
    }, 0.5)
  })
}

function sunDeck(r: Setting): void {
  const spots: [number, Finish, boolean][] = [[1.47, F.ochre, false], [2.0, F.clay, true], [2.92, F.linen, false], [3.45, F.ochre, false]]
  for (const [x, towel, used] of spots) r.put(x, PAVING, -0.82, () => lounger(r, { towel, used }))
  // the parasol, square and slightly domed, with its ribs
  r.put(2.455, PAVING, -0.88, () => {
    r.drum([0, 0, 0], 0.26, 0.24, 0.07, F.slabStone, 20)
    r.rod([0, 0.05, 0], [0, 2.18, 0], 0.024, F.honeyPlain, 8)
    const half = 1.3
    r.cloth(12, 12, (u, v) => {
      const [x, z] = [(u - 0.5) * 2, (v - 0.5) * 2]
      const out = Math.max(Math.abs(x), Math.abs(z))
      const seam = Math.abs(Math.abs(x) - Math.abs(z))
      return new Vector3(x * half, 2.18 - 0.2 * out - 0.03 * out * Math.min(1, seam * 2), z * half)
    }, F.ivory, true)
    for (let side = 0; side < 4; side++) r.inside(0, 0, 0, () => r.cloth(12, 1, (u, v) => new Vector3((u - 0.5) * 2 * half, 1.98 - 0.03 * Math.min(1, Math.abs(1 - Math.abs(u * 2 - 1)) * 2) - 0.1 * (1 - v), half), F.ivory), side * Math.PI / 2)
    if (r.fine) for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) r.rod([0, 2.1, 0], [x * half * 0.98, 1.955, z * half * 0.98], 0.01, F.honeyPlain)
    r.shade([-half, half], [2, 2.1], [-half, half])
  })
  for (const [x, z] of [[2.3, -0.62], [2.63, -0.7]]) r.put(x, PAVING, z, () => {
    r.drum([0, 0, 0], 0.17, 0.2, 0.36, F.hearthStone, 18, true)
    r.close(() => {
      if (x < 2.5) { r.turned([0.03, 0.36, 0], [[0.03, 0], [0.036, 0.01], [0.04, 0.13], [0.035, 0.13], [0.03, 0.02]], F.clearGlass, 14, true); r.ball([0.03, 0.44, 0], [0.028, 0.03, 0.028], F.ochre, 1) }
      else { r.box([-0.04, 0.04], [0.36, 0.369], [-0.07, 0.07], F.dark, { shade: false, bevel: 0 }); pile(r, [0.02, 0.36, 0.13], 1, seeded(6), 0.12) }
    })
  })
}

export const FIRE_TABLE = { x: 4.7, y: 0.497, z: -0.83, length: 0.5 }

function deepSofa(r: Setting, wide: number, cushions: readonly Finish[]): void {
  const w = wide / 2
  r.box([-w, w], [0.06, 0.14], [-0.44, 0.44], F.honeyPlain, { bevel: 0.012 })
  for (const x of [-w, w - 0.07]) r.box([x, x + 0.07], [0.14, 0.52], [-0.44, 0.44], F.honeyPlain, { bevel: 0.012 })
  r.box([-w + 0.07, w - 0.07], [0.14, 0.58], [-0.44, -0.37], F.honeyPlain, { bevel: 0.012 })
  const seats = Math.max(1, Math.round((wide - 0.14) / 0.85))
  const pitch = (wide - 0.16) / seats
  for (let i = 0; i < seats; i++) {
    const x = -w + 0.08 + pitch * (i + 0.5)
    r.box([x - pitch / 2 + 0.005, x + pitch / 2 - 0.005], [0.14, 0.38], [-0.36, 0.44], F.ivory, { bevel: 0.045 })
    r.cushion([x, 0.56, -0.26], [pitch * 0.95, 0.24, 0.44], F.ivory, { pitch: 1.25 })
  }
  cushions.forEach((cloth, i) => { if (r.soft) r.cushion([(i / Math.max(1, cushions.length - 1) - 0.5) * (wide - 0.65), 0.53, -0.08], [0.44, 0.15, 0.42], cloth, { pitch: 1.05, yaw: i % 2 ? -0.3 : 0.25 }) })
}

function fireside(r: Setting): void {
  const { x, z } = FIRE_TABLE
  r.box([x - 0.36, x + 0.36], [PAVING, 0.478], [z - 0.16, z + 0.16], F.hearthStone, { bevel: 0.006, ...(r.soft ? {} : { cell: 0.2 }) })
  for (const [z0, z1] of [[z - 0.17, z - 0.05], [z + 0.05, z + 0.17]]) r.box([x - 0.38, x + 0.38], [0.478, 0.5], [z0, z1], F.slabStone, { cell: 0.12 })
  for (const [x0, x1] of [[x - 0.38, x - 0.28], [x + 0.28, x + 0.38]]) r.box([x0, x1], [0.478, 0.5], [z - 0.05, z + 0.05], F.slabStone)
  r.panel([x - 0.28, 0.494, z + 0.05], [0.56, 0, 0], [0, 0, -0.1], F.embers, 0.1)
  if (r.soft) {
    const random = seeded(15)
    for (let i = 0; i < (r.fine ? 30 : 12); i++) r.ball([x + (random() - 0.5) * 0.52, 0.495, z + (random() - 0.5) * 0.08], [0.011, 0.007, 0.01], random() < 0.4 ? F.embers : F.dark, 0)
  }
  for (const along of [-0.19, 0, 0.19]) r.lamp([x + along, 0.56, z], [0.045, 0, 0], { fire: true, size: 0.07 })
  r.put(x, PAVING, z - 0.52, () => deepSofa(r, 2.7, [F.clay, F.ochre, F.aubergine]))
  r.put(x - 0.68, PAVING, z + 0.08, () => deepSofa(r, 0.95, [F.ochre]), 1.45)
  r.put(x + 0.68, PAVING, z + 0.08, () => { deepSofa(r, 0.95, [F.clay]); if (r.soft) throwOver(r, [0.1, 0.392, 0.05], 0.5, 0.7, F.bottle) }, -1.5)
  r.close(() => { for (const [dx, tone] of [[-0.32, F.clay], [0.33, F.ivory]] as const) r.put(x + dx, 0.5, z + 0.11, () => mug(r, [0, 0, 0], tone)) })
}

/** Dinner in the shade of the upper floor, before a wall of oak and planting. */
function outdoorDining(r: Setting): void {
  slats(r, -5.55, -3.05, 0.5, 1.385, -4.594, F.honeyOak, 0.08)
  const deck = r.soft ? 0.13 : 0.3
  r.panel([-5.5, PAVING, -2.0], [2.4, 0, 0], [0, 0, -2.36], P.timberDeck, deck)
  r.box([-5.5, -3.08], [PAVING - 0.02, 0.5], [-4.59, -4.36], P.bladeStone, { faces: 'tf', cell: deck })
  r.panel([-5.47, 0.502, -4.385], [2.36, 0, 0], [0, 0, -0.18], gravel, deck)
  if (r.soft) r.add((s) => {
    const random = seeded(31)
    for (let i = 0; i < 9; i++) (i % 3 ? grassTuft(s, new Vector3(-5.35 + i * 0.27, 0.5, -4.47), 0.2 + (i % 2) * 0.07, 11, random) : rosette(s, new Vector3(-5.35 + i * 0.27, 0.5, -4.47), 0.12, 14))
  })
  if (r.soft) r.box([-5.45, -3.15], [1.372, 1.38], [-4.55, -4.52], F.strip, { shade: false, bevel: 0 })
  for (const x of [-5.1, -4.6, -4.1, -3.6]) r.lamp([x, 1.37, -4.44], times(WARM.room, 0.055), { down: 0.7, size: 0.07 })
  const [x, z] = [-4.32, -3.0]
  r.put(x, PAVING, z, () => {
    r.box([-1.1, 1.1], [0.7, 0.74], [-0.45, 0.45], F.honeyOak, { cell: r.soft ? 0.18 : 0.5 })
    for (const side of [-1, 1]) for (const d of [-0.36, 0.3]) r.box([side * 0.98 - 0.04, side * 0.98 + 0.04], [0, 0.7], [d, d + 0.07], F.honeyPlain)
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) r.inside((i - 1) * 0.68, 0, side * 0.5, () => diningChair(r, F.bronze, F.linen), side > 0 ? Math.PI : 0)
    if (!r.soft) return
    r.cloth(4, 14, (u, v) => new Vector3((v - 0.5) * 2.16, 0.745, (u - 0.5) * 0.34), F.linen)
    bowl(r, [0, 0.745, 0], 0.18, F.ivory)
    for (const [dx, dz, k] of [[-0.05, 0, 0], [0.05, 0.03, 2], [0, -0.06, 0]]) r.ball([dx, 0.82, dz], 0.042, F.fruit[k])
    r.close(() => {
      vase(r, [0.55, 0.745, 0.05], 0.2, F.bottle)
      // three candles in glass, one of them burnt further down
      for (const [dx, tall] of [[-0.42, 0.1], [-0.55, 0.07], [-0.49, 0.045]]) {
        r.turned([dx, 0.746, 0.04 + tall * 0.6], [[0.04, 0], [0.045, 0.16], [0.042, 0.16], [0.038, 0.005]], F.clearGlass, 14, true)
        r.drum([dx, 0.75, 0.04 + tall * 0.6], 0.022, 0.022, tall, F.ivory, 10)
        r.ball([dx, 0.765 + tall, 0.04 + tall * 0.6], [0.005, 0.013, 0.005], F.bulb, 1)
      }
    })
  })
  for (const side of [-1, 0, 1]) r.put(x + side * 0.29, 1.386, z, () => {
    // lamps of basket work
    r.rod([0, 0, 0], [0, -0.75, 0], 0.005, F.bronze, 3)
    r.turned([0, -1.06, 0], [[0.12, 0], [0.19, 0.09], [0.2, 0.17], [0.14, 0.28], [0.04, 0.32]], F.shadeLit, 16)
    if (r.fine) for (const [y, radius] of [[0, 0.122], [0.09, 0.193], [0.17, 0.203], [0.235, 0.172], [0.28, 0.143]]) r.turned([0, -1.06 + y, 0], [[radius, -0.006], [radius + 0.007, 0], [radius, 0.006]], F.leather, 16)
    r.lamp([0, -0.96, 0], times(WARM.table, 0.09), { size: 0.18 })
  })
}

/** What lies under the water: broad steps at the shallow end, and lights in the walls. The water above it is one surface, so it is drawn upon that, moving as it does. */
function underWater(r: Setting): void {
  const pale: Finish = { ...pool, colour: F.shifted(pool, 0.55).colour, glow: 0.5 }
  const paler: Finish = { ...pool, colour: F.shifted(pool, 0.85).colour, glow: 0.62 }
  const step = (x0: number, x1: number, tone: Finish, lift: number) => r.panel([x0, WATER + lift, -0.12], [x1 - x0, 0, 0], [0, 0, -1.56], tone, 0.4)
  step(-0.86, -0.62, pale, 0)
  step(-0.62, -0.36, paler, 0.0006)
  // each light is a soft fan across the water from the wall it is in
  const rings = r.soft ? 6 : 3
  const around = r.soft ? 14 : 7
  for (const x of [-5.2, -4.1, -3.0, -1.9]) r.add((s) => {
    const up = new Vector3(0, 1, 0)
    const grid = Array.from({ length: rings + 1 }, (_, i) => Array.from({ length: around + 1 }, (_, k) => {
      const [far, angle] = [i / rings, (k / around) * Math.PI]
      const fade = (1 - far) ** 2 * (0.25 + 0.75 * Math.sin(angle))
      const tone = { ...pool, colour: pool.colour.clone().lerp(LIT, fade * 0.8) }
      return s.vertex(new Vector3(x + Math.cos(angle) * far * 0.5, WATER + 0.0012, -1.735 + Math.sin(angle) * far * 1.25), up, tone, pool.glow + fade * 1.5)
    }))
    for (let i = 0; i < rings; i++) for (let k = 0; k < around; k++) s.quad(grid[i][k], grid[i][k + 1], grid[i + 1][k + 1], grid[i + 1][k])
  })
  if (!r.soft) return
  // a rail to hold on to
  for (const z of [-1.5, -1.36]) r.tube([[-0.18, 0.36, z, 0.007], [-0.19, 0.56, z, 0.007], [-0.28, 0.61, z, 0.007], [-0.42, 0.5, z, 0.007], [-0.5, 0.3, z, 0.007]], 12, 5, F.steel)
}
const LIT = F.shifted(F.poolLight, -0.25).colour

function pots(r: Setting): void {
  const planted = (x: number, z: number, tall: number, pot: Finish, grow: (s: Parameters<Parameters<Setting['add']>[0]>[0], top: number) => void) => r.put(x, PAVING, z, () => {
    r.turned([0, 0, 0], [[0.15, 0], [0.24, tall * 0.4], [0.26, tall], [0.23, tall], [0.22, tall * 0.92], [0, tall * 0.92]], pot, 20)
    r.shade([-0.2, 0.2], [0, tall], [-0.2, 0.2])
    r.add((s) => grow(s, tall * 0.92))
  })
  const random = seeded(23)
  planted(1.28, -1.55, 0.55, F.clay, (s, top) => olive(s, new Vector3(0, top, 0), 1.7, r.fine ? 190 : r.soft ? 100 : 24, random))
  planted(3.95, -1.62, 0.42, F.bronze, (s, top) => grassTuft(s, new Vector3(0, top, 0), 0.7, r.soft ? 26 : 8, random))
  planted(-5.75, -2.3, 0.5, F.clay, (s, top) => rosette(s, new Vector3(0, top, 0), 0.6, r.soft ? 26 : 12))
  planted(5.42, -1.62, 0.6, F.clay, (s, top) => grassTuft(s, new Vector3(0, top, 0), 0.8, r.soft ? 28 : 8, random))
  if (r.soft) planted(4.13, -1.72, 0.28, F.clay, (s, top) => rosette(s, new Vector3(0, top, 0), 0.32, 18))
}

/** The rooms open on to the terrace: what falls out of them lies on the stone. */
function spill(r: Setting): void {
  for (const x of [-2.1, -1.2, -0.3, 0.6, 1.5]) r.lamp([x, 1.0, -2.5], times(WARM.room, 0.09), { size: 0.3 })
  for (const x of [3.4, 4.3, 5.2]) r.lamp([x, 1.05, -2.4], times(WARM.work, 0.09), { size: 0.3 })
  // paving in the shade of the house, over the plainer slabs, in pieces fine enough for the light to fall away across them
  const cell = r.soft ? 0.12 : 0.24
  for (const [x0, x1, z0, z1] of [[-2.58, 1.02, -2.33, -1.9], [1.06, 5.6, -1.72, -0.36], [2.76, 5.72, -2.1, -1.74]]) r.panel([x0, PAVING + 0.001, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], F.terrace, cell)
}

/** Frames with a real depth, two doors slid half open, gutters, drips, joints and corners. */
function building(r: Setting): void {
  const frame = (x0: number, x1: number, bays: number, y0: number, y1: number, z: number, open: number | null) => {
    const wide = (x1 - x0) / bays
    for (const y of [y0, y1 - 0.022]) r.box([x0, x1], [y, y + 0.022], [z - 0.045, z + 0.045], F.bronze, { bevel: r.fine ? 0.004 : 0, shade: false })
    if (!r.soft) return
    for (let i = 0; i <= bays; i++) r.box([x0 + i * wide - 0.012, x0 + i * wide + 0.012], [y0, y1], [z - 0.045, z + 0.032], F.bronze, { bevel: r.fine ? 0.004 : 0, shade: false })
    // each pane has a slim frame of its own
    for (let i = 0; i < bays; i++) {
      if (i === open) continue
      const [a, b] = [x0 + i * wide + 0.012, x0 + (i + 1) * wide - 0.012]
      for (const at of [a, b - 0.007]) r.box([at, at + 0.007], [y0 + 0.022, y1 - 0.022], [z - 0.012, z + 0.018], F.bronze, { bevel: 0, shade: false, faces: 'flrk' })
      for (const y of [y0 + 0.022, y1 - 0.029]) r.box([a, b], [y, y + 0.007], [z - 0.012, z + 0.018], F.bronze, { bevel: 0, shade: false, faces: 'tbfk' })
    }
    if (open === null) return
    // the door that is open has slid behind its neighbour
    const a = x0 + (open + 0.55) * wide
    for (const at of [a, a + wide - 0.03]) r.box([at, at + 0.018], [y0 + 0.022, y1 - 0.022], [z - 0.04, z - 0.018], F.bronze, { bevel: 0, shade: false })
    r.rod([a + 0.03, y0 + 0.38, z - 0.008], [a + 0.03, y0 + 0.6, z - 0.008], 0.005, F.brass)
  }
  frame(-2.6, 2.3, 6, 0.34, 1.38, -2.35, 3)
  frame(3.0, 5.7, 3, 0.34, 1.38, -2.1, 1)
  frame(-5.3, 1.9, 9, 1.62, 2.54, -1.55, 3)

  // gutters along the eaves, and a drip under each edge
  if (r.soft) {
    r.box([-6.15, 2.35], [2.655, 2.688], [-0.735, -0.715], F.bronze, { bevel: 0, shade: false })
    r.box([-6.165, -6.145], [2.655, 2.688], [-4.9, -0.715], F.bronze, { bevel: 0, shade: false })
    r.box([2.72, 6.5], [1.517, 1.548], [-1.262, -1.242], F.bronze, { bevel: 0, shade: false })
    r.box([6.495, 6.515], [1.517, 1.548], [-4.9, -1.242], F.bronze, { bevel: 0, shade: false })
    r.box([-6.1, 2.33], [2.528, 2.54], [-0.752, -0.742], F.bronze, { bevel: 0, shade: false })
    r.box([-5.66, 2.33], [1.388, 1.4], [-1.182, -1.172], F.bronze, { bevel: 0, shade: false })
    r.box([2.74, 6.46], [1.388, 1.4], [-1.282, -1.272], F.bronze, { bevel: 0, shade: false })
    // posts of the balcony rail, and rain chains at two corners
    for (let x = -5.58; x < 2.25; x += 0.8) r.box([x, x + 0.01], [1.62, 1.9], [-1.206, -1.194], F.bronze, { bevel: 0, shade: false })
    for (const x of [-6.1, 6.44]) {
      const [top, z] = x < 0 ? [2.53, -0.78] : [1.39, -1.31]
      r.rod([x, 0.36, z], [x, top, z], 0.004, F.bronze)
      if (r.fine) for (let y = 0.4; y < top; y += 0.075) r.turned([x, y, z], [[0.005, 0], [0.014, 0.022], [0.012, 0.022]], F.bronze, 8)
    }
  }
  // the stone of the great wall is laid in courses
  if (r.fine) for (let i = 1; i < 9; i++) {
    const y = 0.34 + i * 0.295
    r.box([2.3492, 2.7208], [y, y + 0.004], [-4.951, -1.3492], F.dark, { faces: 'flr', bevel: 0, shade: false })
    if (y < 1.38) r.box([-3.0008, -2.6192], [y, y + 0.004], [-4.7, -1.8992], F.dark, { faces: 'flr', bevel: 0, shade: false })
  }
  // cladding turns the corner of the upper floor, and the chimney comes through the roof
  if (r.soft) {
    for (let i = 0; i < 4; i++) r.box([-5.335, -5.3], [1.62, 2.54], [-4.47 + i * 0.075, -4.42 + i * 0.075], P.timberDark, { bevel: 0, shade: false })
    r.box([-5.336, -5.296], [1.62, 2.54], [-4.505, -4.47], F.bronze, { bevel: 0, shade: false })
  }
  r.box([-1.8, -1.12], [2.68, 2.93], [-4.72, -4.46], F.hearthStone, { cell: 0.2, faces: 'flrk' })
  r.box([-1.83, -1.09], [2.93, 2.955], [-4.75, -4.43], P.plaster)
  if (r.soft) r.box([-1.7, -1.22], [2.955, 2.985], [-4.68, -4.5], F.bronze, { bevel: 0 })
}

export function outdoors(r: Setting): void {
  masses(r)
  spill(r)
  sunDeck(r)
  fireside(r)
  outdoorDining(r)
  underWater(r)
  pots(r)
  building(r)
}

