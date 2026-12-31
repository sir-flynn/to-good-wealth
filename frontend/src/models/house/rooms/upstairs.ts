import { Matrix4, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { seeded } from '../../sculpt/random'
import * as F from './finishes'
import { boarded, hangings, slats, WELL } from './ground'
import { bed } from './pieces/beds'
import { downlights, tableLamp, times, WARM } from './pieces/lamps'
import { throwOver, tubChair } from './pieces/seats'
import { books, bowl, framed, mug, pile, potted, rug, vase } from './pieces/things'
import { METRE, type Setting } from './setting'

export const UP = { floor: 1.642, ceiling: 2.506, back: -3.82, front: -1.57 }
const FLOOR = UP.floor + 0.004
const HIGH = UP.ceiling - UP.floor

/** Where each room upstairs begins and ends, from left to right. */
export const SPANS = { bath: [-5.29, -4.14], bedroom: [-4.1, -2.1], study: [-2.06, -0.6], landing: [-0.56, 0.46], younger: [0.5, 1.89] } as const

interface Walls { left?: Finish; right?: Finish; back: Finish; floor?: Finish; deep?: number }

function linings(r: Setting, [x0, x1]: readonly [number, number], { left, right, back, floor = F.honeyOak, deep = UP.back }: Walls): void {
  const cell = r.fine ? 0.075 : r.soft ? 0.11 : 0.22
  r.panel([x0, FLOOR, UP.front], [x1 - x0, 0, 0], [0, 0, deep - UP.front], floor, cell)
  boarded(r, [x0, x1], [deep, UP.front], UP.ceiling)
  r.panel([x0, UP.floor, deep], [x1 - x0, 0, 0], [0, HIGH, 0], back, cell)
  const thick = 0.02
  if (left) r.box([x0 - thick, x0], [UP.floor, UP.ceiling], [deep, UP.front], left, { faces: 'rf', cell, shade: false })
  if (right) r.box([x1, x1 + thick], [UP.floor, UP.ceiling], [deep, UP.front], right, { faces: 'lf', cell, shade: false })
  if (r.fine) r.box([x0, x1], [FLOOR, FLOOR + 0.026], [deep, deep + 0.005], F.smokedPlain, { faces: 'tf', bevel: 0, shade: false })
}

/** A plain door in a back wall. */
function door(r: Setting, x: number, wood: Finish, deep = UP.back): void {
  r.put(x, UP.floor, deep, () => {
    r.box([-0.45, 0.45], [0, 2.16], [0, 0.012], F.bronze, { faces: 'tflr', shade: false })
    r.box([-0.42, 0.42], [0, 2.13], [0.012, 0.03], wood, { cell: 0.5, shade: false, bevel: 0.004 })
    if (r.soft) r.rod([0.34, 1.02, 0.05], [0.22, 1.02, 0.05], 0.011, F.brass)
  })
}

/** The bath, behind the timber fins: a tub cut from one stone, by the window. */
export function bath(r: Setting): void {
  const [x0, x1] = SPANS.bath
  linings(r, SPANS.bath, { right: F.slabStone, back: F.slabStone, floor: F.paleStone })
  r.put((x0 + x1) / 2 + 0.02, FLOOR, -2.14, () => {
    // an oval that is thick at the rim, lying along the window
    const ring = (w: number, d: number, y: number) => (u: number) => new Vector3(Math.cos(u * Math.PI * 2) * w, y, -Math.sin(u * Math.PI * 2) * d)
    const steps: [number, number, number][] = [[0.68, 0.3, 0], [0.78, 0.37, 0.12], [0.87, 0.42, 0.4], [0.9, 0.44, 0.57], [0.88, 0.42, 0.585], [0.83, 0.37, 0.57], [0.78, 0.33, 0.44]]
    const at = (u: number, v: number) => {
      const place = Math.min(steps.length - 1.0001, v * (steps.length - 1))
      const k = Math.floor(place)
      return ring(...steps[k])(u).lerp(ring(...steps[k + 1])(u), place - k)
    }
    r.cloth(28, 12, at, F.slabStone)
    r.shade([-0.75, 0.75], [0, 0.5], [-0.32, 0.32])
    r.cloth(20, 1, (u, v) => ring(0.795 * v, 0.34 * v, 0.47)(u), r.soft ? BATHWATER : F.rugPale)
    if (!r.soft) return
    r.tube([[0.2, 0, -0.62, 0.018], [0.2, 0.7, -0.62, 0.018], [0.2, 0.9, -0.55, 0.017], [0.2, 0.92, -0.38, 0.016], [0.2, 0.82, -0.3, 0.016]], 14, 6, F.brass)
    throwOver(r, [-0.5, 0.59, 0.32], 0.4, 0.5, F.clay, 0.12)
    r.close(() => {
      r.ball([0.36, 0.5, 0.06], [0.05, 0.035, 0.035], F.duck, 2)
      r.ball([0.395, 0.545, 0.06], 0.024, F.duck, 2)
      r.ball([0.423, 0.542, 0.06], [0.012, 0.005, 0.009], F.clay, 1)
      r.drum([0.62, 0.585, 0.32], 0.03, 0.03, 0.06, F.ivory, 12)
      r.ball([0.62, 0.665, 0.32], [0.006, 0.014, 0.006], F.bulb, 1)
    })
  })
  r.lamp([x1 - 0.32, UP.floor + 0.27, -2.0], times(WARM.candle, 0.04), { size: 0.08 })
  // a shelf of oak with a bowl on it, and a mirror that carries its own light
  r.put((x0 + x1) / 2 - 0.08, FLOOR, UP.back + 0.004, () => {
    r.box([-0.85, 0.85], [0.62, 0.84], [0, 0.48], F.smokedOak, { cell: r.soft ? 0.2 : 0.5 })
    r.box([-0.87, 0.87], [0.84, 0.88], [0, 0.5], F.slabStone, { cell: r.soft ? 0.2 : 0.5 })
    for (const x of [-0.4, 0.4]) {
      bowl(r, [x, 0.88, 0.25], 0.19, F.ivory)
      if (r.soft) { r.rod([x, 0.88, 0.06], [x, 1.12, 0.06], 0.011, F.brass); r.rod([x, 1.12, 0.06], [x, 1.12, 0.2], 0.01, F.brass) }
      r.within(new Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 1.62, 0.02), () => {
        r.turned([0, 0, 0], [[0.31, 0.01], [0, 0.01]], F.mirror, 30)
        r.turned([0, -0.01, 0], [[0.31, 0.02], [0.335, 0.02], [0.335, 0]], F.strip, 30)
      })
      r.lamp([x, 1.62, 0.22], times(WARM.room, 0.1), { size: 0.16 })
    }
    r.close(() => {
      for (let i = 0; i < 3; i++) r.box([-0.1, 0.13], [0.88 + i * 0.045, 0.92 + i * 0.045], [0.1, 0.36], i === 1 ? F.clay : F.ivory, { shade: false, bevel: 0.014 })
      for (const [x, tone] of [[0.68, F.bottle], [0.74, F.ochre]] as const) r.turned([x, 0.88, 0.14], [[0.025, 0], [0.028, 0.13], [0.01, 0.16], [0.01, 0.2], [0, 0.2]], tone, 10)
    })
  })
  r.put(x0 + 0.22, FLOOR, -3.0, () => potted(r, 1.75, F.bronze, 61, 16))
  // towels on a ladder
  if (r.soft) r.put(x1 - 0.02, FLOOR, -2.95, () => {
    for (const x of [-0.24, 0.24]) r.rod([x, 0, 0.36], [x, 1.8, 0.04], 0.018, F.smokedPlain)
    for (const y of [0.4, 0.8, 1.2, 1.6]) r.rod([-0.24, y, 0.36 - 0.178 * y], [0.24, y, 0.36 - 0.178 * y], 0.012, F.smokedPlain)
    r.cloth(6, 5, (u, v) => new Vector3((u - 0.5) * 0.4, 0.78 + v * 0.45, 0.19 + 0.008 * Math.sin(u * 14)), F.ivory)
    r.cloth(6, 5, (u, v) => new Vector3((u - 0.5) * 0.36, 1.2 + v * 0.42, 0.115 + 0.008 * Math.sin(u * 12)), F.clay)
  }, -Math.PI / 2)
}
const BATHWATER: Finish = { ...F.steel, roughness: 0.06, metalness: 0, colour: F.ink.colour }

/** The bed is all there is to look at, before a wall of oak. */
export function bedroom(r: Setting): void {
  const [x0, x1] = SPANS.bedroom
  linings(r, SPANS.bedroom, { left: F.plaster, right: F.plaster, back: F.plaster })
  const middle = (x0 + x1) / 2 + 0.04
  const [z, head] = [UP.back + 0.02, FLOOR + 0.42]
  slats(r, x0, x1, FLOOR, head, z, F.smokedOak, 0.07)
  r.box([x0, x1], [head, head + 0.014], [UP.back, z + 0.022], F.smokedPlain, { cell: 0.2 })
  if (r.soft) r.box([x0 + 0.02, x1 - 0.02], [head + 0.012, head + 0.017], [UP.back + 0.004, UP.back + 0.014], F.strip, { shade: false, bevel: 0, faces: 't' })
  for (const t of [0.15, 0.5, 0.85]) r.lamp([x0 + (x1 - x0) * t, head + 0.04, UP.back + 0.03], times(WARM.bed, 0.018), { down: -0.5, size: 0.06 })

  r.put(middle, FLOOR, -3.35, () => rug(r, 3.3, 2.1, F.rugPale, F.plasterDeep, r.soft ? 0.22 : 0.5))
  r.put(middle, FLOOR, z + 0.03, () => bed(r, 1.8, 2.05, { cover: F.linen, folded: F.clay, pillows: [F.ivory, F.ivory, F.aubergine, F.aubergine, F.ochre] }))
  for (const side of [-1, 1]) r.put(middle + side * 0.47, FLOOR, z + 0.1, () => {
    r.box([-0.25, 0.25], [0.24, 0.46], [-0.18, 0.2], F.smokedOak)
    if (r.soft) r.rod([-0.06, 0.35, 0.212], [0.06, 0.35, 0.212], 0.007, F.brass)
    r.inside(0.04, 0.46, -0.02, () => tableLamp(r, 1.2, times(WARM.bed, 0.11)))
    r.close(() => {
      // one reads, and the other gets up
      if (side < 0) pile(r, [-0.13, 0.46, 0.07], 9, seeded(77), 0.17)
      else { r.box([-0.17, -0.07], [0.46, 0.53], [0.06, 0.11], F.dark, { bevel: 0.008 }); r.panel([-0.16, 0.475, 0.111], [0.08, 0, 0], [0, 0.04, 0], F.strip) }
    })
  })
  // a long picture over the head: hills, or somebody lying down
  r.put(middle, UP.floor + 0.625, UP.back + 0.003, () => framed(r, 1.9, 0.46, () => {
    const hill = (lift: number, phase: number, tall: number, tone: Finish) => r.cloth(16, 1, (u, v) => new Vector3((u - 0.5) * 1.7, -0.17 + v * (0.1 + tall * (0.5 + 0.5 * Math.sin(u * 5 + phase)) + 0.02 * Math.sin(u * 11)), lift), tone)
    hill(0.001, 0.4, 0.2, F.rugPale)
    hill(0.002, 2.2, 0.13, F.clay)
    hill(0.003, 4.2, 0.08, F.aubergine)
  }, F.smokedPlain))

  // the wardrobe, along the wall at the right, and one door of it not quite shut
  const [a, b] = [-3.72, -2.62]
  r.box([x1 - 0.23, x1], [FLOOR, UP.ceiling - 0.03], [a, b], F.smokedOak, { cell: 0.12, faces: 'flkt' })
  if (r.soft) for (let i = 1; i < 6; i++) {
    const at = a + ((b - a) * i) / 6
    r.box([x1 - 0.232, x1 - 0.23], [FLOOR + 0.02, UP.ceiling - 0.05], [at - 0.002, at + 0.002], F.dark, { faces: 'l', bevel: 0, shade: false })
    if (i % 2) for (const side of [-0.012, 0.012]) r.rod([x1 - 0.238, FLOOR + 0.33, at + side], [x1 - 0.238, FLOOR + 0.47, at + side], 0.003, F.brass)
  }
  // a chair by the glass, with the jacket of a suit that is not needed much any more
  r.put(x0 + 0.34, FLOOR, -2.1, () => {
    tubChair(r, F.bottle)
    if (!r.soft) return
    r.cloth(12, 8, (u, v) => {
      const angle = Math.PI * (0.5 + 0.34 * (u * 2 - 1))
      const over = v * 0.62
      const down = Math.max(0, over - 0.12)
      return new Vector3(Math.cos(angle) * (0.36 + Math.min(over, 0.12)), 0.73 - down, -Math.sin(angle) * (0.36 + Math.min(over, 0.12)) - 0.012 - 0.01 * Math.sin(u * 20))
    }, F.dark)
    r.close(() => r.cloth(3, 8, (u, v) => new Vector3(0.1 + (u - 0.5) * 0.07, 0.75 - Math.abs(v - 0.3) * 0.5, -0.3 - (v - 0.3) * 0.26), F.clay))
  }, 0.75)
  r.put(x0 + 0.33, FLOOR, -2.5, () => { r.close(() => { for (const x of [-0.12, 0.05]) r.ball([x, 0.04, 0], [0.05, 0.04, 0.13], F.leather, 1) }) }, 0.4)
  hangings(r, UP.front - 0.05, HIGH, [[x0 + 0.02, x0 + 0.27], [x1 - 0.27, x1 - 0.02]], FLOOR)
  r.put(middle, UP.ceiling, -2.5, () => downlights(r, [[-1.6, 0.6], [1.6, 0.6]], times(WARM.bed, 0.035)))
}

/** The desk faces the view, and so does the telescope. */
export function study(r: Setting): void {
  const [x0, x1] = SPANS.study
  linings(r, SPANS.study, { left: F.bottleWall, right: F.bottleWall, back: F.bottleWall })
  const back = UP.back + 0.003
  // shelves the whole width of the wall, with a gap for the one thing that is framed
  const random = seeded(55)
  const [from, to, front] = [x0 + 0.02, x1 - 0.42, back + 0.13]
  r.box([from, x1 - 0.02], [FLOOR, FLOOR + 0.24], [back, front + 0.05], F.smokedOak, { cell: 0.16, faces: 'tflr' })
  for (const x of [from, (from + to) / 2, to]) r.box([x - 0.006, x + 0.006], [FLOOR + 0.24, UP.ceiling - 0.05], [back, front], F.smokedPlain)
  const rows = 3
  for (let row = 0; row <= rows; row++) {
    const y = FLOOR + 0.24 + (row * (HIGH - 0.3)) / rows
    r.box([from, to], [y - 0.011, y], [back, front], F.smokedPlain, { cell: 0.15 })
    if (row === rows) continue
    r.lamp([(from + to) / 2, y + 0.18, front], times(WARM.desk, 0.012), { size: 0.07 })
    for (const half of [0, 1]) {
      const [a, b] = [from + (half * (to - from)) / 2 + 0.012, from + ((half + 1) * (to - from)) / 2 - 0.012]
      const some = (row + half) % 3 === 1 ? 0.55 : 1
      r.put(0, y, 0, () => books(r, a / METRE, (a + (b - a) * some) / METRE, 0, (front - 0.012) / METRE, 0.4, random, [F.leather, F.bottle, F.ochre, F.ink, F.linen, F.dark, F.clay]))
      if (some < 1) r.put(a + (b - a) * 0.8, y, back + 0.07, () => (row ? vase(r, [0, 0, 0], 0.27, F.ochre) : r.ball([0, 0.1, 0], 0.1, F.slabStone)))
    }
  }
  // the first payslip, the only thing they ever framed
  r.put(x1 - 0.21, UP.floor + 0.5, back, () => framed(r, 0.52, 0.66, () => {
    r.panel([-0.14, -0.19, 0.001], [0.28, 0, 0], [0, 0.38, 0], F.paper)
    r.close(() => {
      for (const [y, x, wide] of [[0.14, -0.11, 0.09], [0.09, -0.11, 0.2], [0.06, -0.11, 0.17], [0.03, -0.11, 0.19], [-0.02, -0.11, 0.12], [-0.05, -0.11, 0.15]]) r.panel([x, y, 0.002], [wide, 0, 0], [0, 0.009, 0], F.plasterDeep)
      r.box([0.03, 0.12], [-0.15, -0.11], [0, 0.003], F.clay, { shade: false, bevel: 0 })
    })
  }, F.brass))
  r.lamp([x1 - 0.21, UP.ceiling - 0.05, back + 0.14], times(WARM.desk, 0.03), { down: 0.8, size: 0.05 })
  // the safe is open, and holds biscuits
  r.put(x1 - 0.2, FLOOR + 0.24, back + 0.085, () => {
    if (!r.soft) return r.box([-0.17, 0.17], [0, 0.32], [-0.14, 0.14], F.dark)
    for (const x of [-0.17, 0.15]) r.box([x, x + 0.02], [0, 0.32], [-0.14, 0.14], F.dark)
    for (const y of [0, 0.3]) r.box([-0.15, 0.15], [y, y + 0.02], [-0.14, 0.14], F.dark)
    r.panel([-0.15, 0.02, -0.12], [0.3, 0, 0], [0, 0.28, 0], F.dark)
    r.inside(-0.17, 0, 0.14, () => { r.box([0, 0.33], [0.005, 0.315], [0, 0.03], F.dark); r.close(() => r.drum([0.2, 0.15, 0.03], 0.03, 0.03, 0.02, F.brass, 12)) }, -1.9)
    r.close(() => {
      r.drum([0.0, 0.02, 0], 0.085, 0.085, 0.13, F.clay, 18)
      for (let i = 0; i < 5; i++) r.inside(-0.02 + (i % 2) * 0.04, 0.15 + i * 0.008, (i % 3) * 0.02 - 0.02, () => r.drum([0, 0, 0], 0.032, 0.032, 0.009, F.honeyPlain, 12))
    })
  })

  r.put((x0 + x1) / 2 - 0.08, FLOOR, -2.62, () => {
    r.box([-0.9, 0.9], [0.71, 0.75], [-0.4, 0.4], F.smokedOak, { cell: r.soft ? 0.18 : 0.6 })
    r.box([0.42, 0.88], [0.1, 0.71], [-0.36, 0.34], F.smokedPlain, { bevel: 0.008 })
    for (const z of [-0.36, 0.3]) r.box([-0.86, -0.8], [0, 0.71], [z, z + 0.06], F.smokedPlain)
    // its lamp bends low over the page
    r.drum([-0.62, 0.75, -0.12], 0.09, 0.08, 0.02, F.brass, 18)
    r.tube([[-0.62, 0.76, -0.12, 0.009], [-0.62, 1.05, -0.12, 0.009], [-0.52, 1.18, -0.08, 0.009], [-0.36, 1.14, -0.02, 0.009]], 12, 5, F.brass)
    r.turned([-0.33, 1.03, 0], [[0.11, 0], [0.1, 0.06], [0.03, 0.11], [0, 0.115]], F.bottle, 18)
    r.turned([-0.33, 1.035, 0], [[0, 0.02], [0.1, 0]], F.bulb, 12)
    r.lamp([-0.33, 1.0, 0], times(WARM.desk, 0.1), { down: 0.7, size: 0.07 })
    r.lamp([-0.33, 1.25, 0.05], times(WARM.desk, 0.075), { size: 0.2 })
    if (!r.soft) return
    r.close(() => {
      r.panel([-0.42, 0.752, 0.18], [0.24, 0, 0.02], [0.02, 0, -0.32], F.paper)
      r.panel([-0.14, 0.753, 0.2], [0.23, 0, -0.05], [-0.06, 0, -0.3], F.ivory)
      r.rod([0.1, 0.756, 0.1], [0.2, 0.756, -0.02], 0.004, F.clay)
      mug(r, [0.3, 0.75, 0.16], F.clay)
    })
    // the laptop is shut
    r.inside(0.42, 0.752, -0.05, () => r.box([-0.17, 0.17], [0, 0.017], [-0.12, 0.12], F.steel, { shade: false, bevel: 0.004 }), 0.15)
  })
  r.put((x0 + x1) / 2 - 0.1, FLOOR, -2.95, () => deskChair(r))
  // the globe, on a stand of its own
  r.put(x1 - 0.19, FLOOR, -3.06, () => {
    r.drum([0, 0, 0], 0.17, 0.15, 0.03, F.smokedPlain, 18)
    r.rod([0, 0.03, 0], [0, 0.62, 0], 0.02, F.brass)
    r.ball([0, 0.88, 0], 0.22, F.ink, r.fine ? 3 : 2)
    if (r.soft) {
      const random = seeded(3)
      for (let i = 0; i < 9; i++) { // land, in our own places
        const [a, b] = [random() * 6.28, random() * 1.8 - 0.8]
        r.ball([Math.cos(a) * Math.cos(b) * 0.185, 0.88 + Math.sin(b) * 0.185, Math.sin(a) * Math.cos(b) * 0.185], [0.055, 0.05, 0.055], F.ochre, 1)
      }
      r.tube(Array.from({ length: 9 }, (_, i) => { const a = -1.9 + (i / 8) * 3.8; return [Math.cos(a) * 0.25, 0.88 + Math.sin(a) * 0.25, 0, 0.008] as const }), 16, 4, F.brass)
    }
  }, 0.5)
  telescope(r, x0 + 0.3, -1.92)
  hangings(r, UP.front - 0.05, HIGH, [[x1 - 0.24, x1 - 0.02]], FLOOR)
}

function deskChair(r: Setting): void {
  for (let i = 0; i < 5; i++) r.rod([0, 0.07, 0], [Math.cos(i * 1.257) * 0.28, 0.03, Math.sin(i * 1.257) * 0.28], 0.016, F.bronze)
  r.rod([0, 0.05, 0], [0, 0.42, 0], 0.025, F.bronze)
  r.box([-0.25, 0.25], [0.42, 0.5], [-0.24, 0.26], F.leather, { bevel: 0.03 })
  r.cloth(8, 5, (u, v) => new Vector3((u - 0.5) * (0.5 - 0.06 * v), 0.5 + v * 0.52, -0.24 - v * 0.07 + 0.32 * (u - 0.5) ** 2), F.leather)
  r.cloth(8, 5, (u, v) => new Vector3((0.5 - u) * (0.5 - 0.06 * v), 0.5 + v * 0.52, -0.285 - v * 0.07 + 0.32 * (u - 0.5) ** 2), F.leather)
}

/** It points at the water, and not at the desk. */
function telescope(r: Setting, x: number, z: number): void {
  r.put(x, FLOOR, z, () => {
    const top = 1.12
    for (const a of [0.5, 2.6, 4.7]) r.rod([0, top, 0], [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], 0.017, F.honeyPlain)
    r.within(new Matrix4().makeRotationY(0.45).multiply(new Matrix4().makeRotationX(Math.PI / 2 - 0.3)).setPosition(0, top + 0.07, 0), () => {
      r.turned([0, -0.42, 0], [[0, 0], [0.022, 0], [0.022, 0.1], [0.036, 0.11], [0.036, 0.4], [0.05, 0.42], [0.05, 0.98], [0.06, 0.98], [0.06, 1.08], [0.05, 1.08], [0.048, 1.04], [0, 1.03]], F.brass, 18)
      if (r.fine) r.turned([0, -0.02, 0], [[0.052, 0], [0.056, 0.02], [0.056, 0.05], [0.052, 0.07]], F.bronze, 18)
    })
    r.ball([0, top + 0.02, 0], 0.04, F.bronze, 1)
  })
}

/** Empty on purpose: the drops of light, the rail and one plant. */
export function landing(r: Setting): void {
  const [x0, x1] = SPANS.landing
  const cell = r.fine ? 0.075 : r.soft ? 0.11 : 0.22
  const [edge, deep] = [WELL.z[1], -4.335]
  r.panel([x0, FLOOR, UP.front], [x1 - x0, 0, 0], [0, 0, edge - UP.front], F.honeyOak, cell)
  r.panel([x0, FLOOR, edge], [WELL.x[0] - x0, 0, 0], [0, 0, deep - edge], F.honeyOak, cell)
  boarded(r, [x0, x1], [deep, UP.front], UP.ceiling)
  slats(r, x0, 0.86, UP.floor, UP.ceiling, deep + 0.002)
  r.box([x0 - 0.02, x0], [UP.floor, UP.ceiling], [deep + 0.5, UP.front], F.plaster, { faces: 'rf', cell, shade: false })
  r.box([x1, x1 + 0.02], [UP.floor, UP.ceiling], [edge, UP.front], F.plaster, { faces: 'lf', cell, shade: false })
  r.clear([WELL.x[0], x1], [FLOOR + 0.02, FLOOR + 0.35], [edge + 0.012, edge + 0.016], F.clearGlass)
  r.box([WELL.x[0] - 0.01, x1], [FLOOR + 0.35, FLOOR + 0.362], [edge + 0.008, edge + 0.02], F.bronze)
  for (const x of [WELL.x[0] - 0.004]) r.rod([x, FLOOR, edge + 0.014], [x, FLOOR + 0.36, edge + 0.014], 0.007, F.bronze)
  for (const y of [1.78, 2.05, 2.32]) r.lamp([0.1, y, -3.74], times(WARM.table, 0.055), { size: 0.18 })
  r.put(x0 + 0.17, FLOOR, -1.86, () => potted(r, 1.95, F.clay, 91, 18))
  r.put(x1 - 0.004, UP.floor + 0.52, -2.5, () => framed(r, 1.3, 0.9, () => {
    for (const [i, tone] of [F.ochre, F.clay, F.aubergine, F.ink].entries()) r.panel([-0.5 + i * 0.25, -0.3 + i * 0.05, 0.002], [0.22, 0, 0], [0, 0.56 - i * 0.09, 0], tone)
  }), -Math.PI / 2)
  r.lamp([x1 - 0.22, UP.ceiling - 0.03, -2.5], times(WARM.room, 0.05), { down: 0.7, size: 0.06 })
  r.put(0.05, FLOOR, -2.5, () => rug(r, 1.2, 3, F.rugDark, F.rugPale, r.soft ? 0.25 : 0.6))
}

/** Somebody younger lives here, under a paper moon. */
export function younger(r: Setting): void {
  const [x0, x1] = SPANS.younger
  const deep = -3.56
  linings(r, SPANS.younger, { left: F.plaster, right: F.plaster, back: YOUNG, deep })
  // drawings, straight on to the wall with tape
  if (r.soft) r.put(x1 - 0.004, UP.floor + 0.46, -2.35, () => {
    for (const [x, y, wide, sky, sun, turn] of [[-0.5, 0.1, 0.42, F.ink, F.duck, 0.06], [0.05, 0.02, 0.32, F.petal, F.clay, -0.05], [0.5, 0.12, 0.4, F.bottle, F.ochre, 0.03]] as const) r.within(new Matrix4().makeRotationZ(turn).setPosition(x, y, 0), () => {
      r.panel([-wide / 2, -0.16, 0], [wide, 0, 0], [0, 0.32, 0], F.paper, 0.3)
      r.panel([-wide / 2 + 0.02, -0.12, 0.001], [wide - 0.04, 0, 0], [0, 0.2, 0], sky, 0.3)
      r.ball([wide * 0.2, 0.03, 0], [0.045, 0.045, 0.003], sun, 1)
      r.box([-wide * 0.3, -wide * 0.02], [-0.12, -0.02], [0, 0.002], F.paper, { shade: false, bevel: 0, faces: 'f' })
    })
  }, -Math.PI / 2, 1.7)
  door(r, x0 + 0.24, F.honeyOak, deep)
  r.put((x0 + x1) / 2 + 0.05, FLOOR, -2.45, () => {
    r.drum([0, 0, 0], 0.72, 0.72, 0.016, F.ochre, 34)
    r.drum([0, 0.0165, 0], 0.6, 0.6, 0.002, F.rugPale, 34)
  })
  // the bed stands along the wall at the back, with a rail of shelves over it
  r.put(x1 - 0.44, FLOOR, deep + 0.02, () => bed(r, 0.95, 1.95, { cover: F.ink, folded: F.ochre, pillows: [F.ivory, F.clay] }))
  if (r.soft) r.put(x1 - 0.44, FLOOR, deep + 0.02, () => {
    // stars on the cover
    const random = seeded(19)
    for (let i = 0; i < 16; i++) r.panel([(random() - 0.5) * 0.8, 0.507, 0.75 + random() * 0.5], [0.035, 0, 0.03], [0.03, 0, -0.035], F.ivory)
  })
  const shelf = FLOOR + 0.5
  r.box([x0 + 0.46, x1 - 0.04], [shelf, shelf + 0.012], [deep, deep + 0.1], F.honeyOak, { cell: 0.2 })
  const high = shelf + 0.2
  r.box([x1 - 0.42, x1 - 0.04], [high, high + 0.012], [deep, deep + 0.09], F.honeyOak, { cell: 0.2 })
  r.put(0, shelf + 0.012, 0, () => books(r, (x0 + 0.5) / METRE, (x0 + 0.86) / METRE, 0, (deep + 0.09) / METRE, 0.27, seeded(29), [F.clay, F.ochre, F.bottle, F.ink, F.ivory]))
  // the piggy bank is out of the reach of parents
  r.put(x1 - 0.22, high + 0.012, deep + 0.05, () => {
    r.ball([0, 0.1, 0], [0.12, 0.085, 0.085], F.petal, 2)
    r.ball([0.12, 0.1, 0.0], [0.03, 0.034, 0.034], F.petal, 1)
    if (r.soft) for (const [x, z] of [[-0.06, -0.04], [-0.06, 0.04], [0.06, -0.04], [0.06, 0.04]]) r.drum([x, 0, z], 0.016, 0.016, 0.04, F.petal, 8)
    r.close(() => { for (const z of [-0.045, 0.045]) r.ball([0.07, 0.175, z], [0.02, 0.028, 0.012], F.petal, 1); r.box([-0.03, 0.03], [0.183, 0.186], [-0.004, 0.004], F.dark, { shade: false, bevel: 0 }) })
  })
  // a rocket and a bear further along
  r.put(x1 - 0.36, shelf + 0.012, deep + 0.05, () => {
    r.turned([0, 0.04, 0], [[0.03, 0], [0.05, 0.08], [0.045, 0.2], [0, 0.3]], F.ivory, 14)
    for (let i = 0; i < 3; i++) r.inside(0, 0, 0, () => r.box([0.03, 0.09], [0, 0.12], [-0.006, 0.006], F.clay, { shade: false }), i * 2.094)
  })
  r.put(x1 - 0.14, shelf + 0.012, deep + 0.055, () => bear(r, 0.9))
  r.put(x1 - 0.52, FLOOR + 0.18, deep + 0.17, () => bear(r, 1.15), 0.4)

  // a tent of cloth, with cushions in it
  r.put(x0 + 0.31, FLOOR, -2.94, () => {
    const [w, h] = [0.6, 1.5]
    for (const [x, z] of [[-w, -w], [w, -w], [-w, w], [w, w]]) r.rod([x, 0, z], [-x * 0.12, h * 1.12, -z * 0.12], 0.014, F.honeyPlain)
    const side = (a: [number, number], b: [number, number], from = 0, to = 1) => r.cloth(8, 6, (u, v) => {
      const t = from + (to - from) * u
      const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      const sag = 1 - 0.05 * Math.sin(v * Math.PI) * Math.sin(t * Math.PI)
      return new Vector3(x * (1 - v) * sag, v * h, z * (1 - v) * sag)
    }, F.ivory)
    side([w, -w], [-w, -w])
    side([-w, -w], [-w, w])
    side([w, w], [w, -w])
    side([-w, w], [w, w], 0, 0.3)
    side([-w, w], [w, w], 0.7, 1)
    r.shade([-0.4, 0.4], [0.05, 0.7], [-0.45, 0.35])
    if (!r.soft) return
    r.cushion([0.0, 0.1, 0.36], [0.5, 0.18, 0.46], F.clay, { yaw: 0.4 })
    r.cushion([-0.14, 0.2, 0.2], [0.4, 0.15, 0.4], F.ochre, { pitch: 0.6, yaw: -0.3 })
  }, 0.35)
  // a small desk at the glass, and what is left of a castle on the floor
  r.put(x1 - 0.32, FLOOR, -1.92, () => {
    r.box([-0.5, 0.5], [0.58, 0.62], [-0.27, 0.27], F.honeyOak, { cell: 0.3 })
    for (const x of [-0.46, 0.42]) for (const z of [-0.23, 0.19]) r.box([x, x + 0.04], [0, 0.58], [z, z + 0.04], F.honeyPlain)
    if (!r.soft) return
    r.inside(-0.1, 0, -0.42, () => {
      r.box([-0.17, 0.17], [0.32, 0.36], [-0.16, 0.16], F.clay)
      r.box([-0.17, 0.17], [0.42, 0.62], [-0.17, -0.14], F.clay)
      for (const x of [-0.16, 0.13]) for (const z of [-0.16, 0.13]) r.box([x, x + 0.03], [0, z < 0 ? 0.62 : 0.32], [z, z + 0.03], F.clay)
    })
    r.close(() => {
      r.panel([-0.3, 0.622, 0.1], [0.28, 0, 0.03], [0.02, 0, -0.2], F.paper)
      for (let i = 0; i < 6; i++) r.rod([-0.02 + i * 0.045, 0.627, -0.1 + (i % 3) * 0.05], [0.05 + i * 0.04, 0.627, 0.02 + (i % 2) * 0.05], 0.006, [F.clay, F.ochre, F.bottle, F.ink, F.petal, F.duck][i])
    })
  })
  r.close(() => r.put(x0 + 0.72, FLOOR + 0.007, -2.3, () => {
    const random = seeded(8)
    for (let i = 0; i < 22; i++) {
      const [x, z] = i < 10 ? [(i % 5) * 0.075 - 0.15, 0] : [(random() - 0.5) * 0.9, 0.12 + random() * 0.6]
      const y = i < 5 ? 0 : i < 10 ? 0.071 : 0
      r.inside(x, y, z, () => r.box([-0.035, 0.035], [0, 0.07], [-0.035, 0.035], [F.clay, F.ochre, F.bottle, F.ink, F.ivory][i % 5], { shade: false, bevel: 0.005 }), i < 10 ? 0 : random() * 3)
    }
  }))
  // the paper moon, and the bunting
  const [mx, my, mz] = [(x0 + x1) / 2 + 0.02, UP.ceiling - 0.25, -2.5]
  r.rod([mx, my, mz], [mx, UP.ceiling, mz], 0.0018, F.bronze, 3)
  r.ball([mx, my, mz], 0.115, F.moon, r.fine ? 3 : 2)
  r.lamp([mx, my, mz], times(WARM.moon, 0.17), { size: 0.17 })
  const flags = r.soft ? 13 : 7
  for (let i = 0; i < flags; i++) {
    const t = (i + 0.5) / flags
    const [x, y] = [x0 + (x1 - x0) * t, UP.ceiling - 0.07 - 0.1 * Math.sin(t * Math.PI)]
    const half = (0.42 * (x1 - x0)) / flags
    r.add((s) => {
      const tone = [F.clay, F.ochre, F.bottle, F.ivory, F.ink][i % 5]
      const [a, b, c] = [[x - half, y], [x, y - 0.085], [x + half, y]].map(([px, py]) => s.vertex(new Vector3(px, py, -3.38), new Vector3(0, 0, 1), tone))
      s.triangle(a, b, c)
    })
  }
  hangings(r, UP.front - 0.05, HIGH, [[x0 + 0.02, x0 + 0.24]], FLOOR)
}
const YOUNG = F.shifted(F.ink, 0.9)

function bear(r: Setting, scale: number): void {
  r.within(new Matrix4().makeScale(scale, scale, scale), () => {
    r.ball([0, 0.09, 0], [0.075, 0.09, 0.065], F.leather, 1)
    r.ball([0, 0.215, 0.01], 0.06, F.leather, 1)
    if (!r.soft) return
    for (const x of [-0.045, 0.045]) { r.ball([x, 0.265, 0], 0.021, F.leather, 1); r.ball([x * 1.5, 0.03, 0.06], [0.026, 0.026, 0.05], F.leather, 1); r.ball([x * 1.8, 0.11, 0.02], [0.022, 0.05, 0.022], F.leather, 1) }
    r.ball([0, 0.2, 0.06], [0.026, 0.02, 0.016], F.linen, 1)
  })
}


