import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { gableRoof } from '../../kit/buildings/roofs'
import type { Capping } from '../../kit/buildings/roofs'
import type { Covering } from '../../kit/buildings/slope'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import * as F from './finishes'
import { bay, chestnut, horseLookingOut } from '../../kit/horses/horse'

export const EAVES = 0.375
const RISE = 0.24
const RIDGE: Capping = { finish: F.slateRidge, radius: 0.011 }
/** The yard: inner faces of the three ranges. */
export const YARD = { left: -1.0, right: 0.2, back: -0.94, front: -0.06 }
export const DEPTH = 0.38
const GROUND = 0.09

type Face = readonly [x: number, z: number, yaw: number]

/** A loose box: lamplit inside, the top door hooked back, the lower one bolted. */
function looseBox(s: Sculptor, [x, z, yaw]: Face, high: boolean): void {
  placed(s, at(x, GROUND, z, 1, { yaw }), (d) => {
    box(d, [-0.062, 0.062], [0, 0.225], [-0.004, 0.003], P.warmWall, { glow: [0.4, 1.3] })
    box(d, [-0.06, 0.06], [0.004, 0.115], [0.002, 0.012], F.doorPaint)
    if (high) box(d, [-0.066, 0.066], [0.112, 0.12], [0.002, 0.015], P.bronze)
    box(d, [0.072, 0.18], [0.125, 0.222], [0.002, 0.01], F.doorPaint)
    box(d, [-0.09, 0.09], [0.225, 0.258], [-0.004, 0.01], F.dressedStone, { bevel: high ? 0.004 : 0 })
    if (high) for (const side of [-1, 1]) box(d, [side * 0.07 - 0.009, side * 0.07 + 0.009], [0, 0.225], [-0.004, 0.008], F.dressedStone)
    if (!high) return
    for (const y of [0.03, 0.09]) box(d, [-0.058, 0.03], [y - 0.004, y + 0.004], [0.012, 0.015], P.bronze)
    for (const y of [0.145, 0.2]) box(d, [0.08, 0.16], [y - 0.004, y + 0.004], [0.01, 0.013], P.bronze)
  })
}

/** A small mullioned window with a dressed surround. */
export function mullioned(s: Sculptor, [x, z, yaw]: Face, foot: number, width: number, height: number, high: boolean): void {
  placed(s, at(x, foot, z, 1, { yaw }), (w) => {
    box(w, [-width / 2 - 0.014, width / 2 + 0.014], [-0.014, height + 0.014], [-0.004, 0.006], F.dressedStone)
    box(w, [-width / 2, width / 2], [0, height], [0, 0.008], P.warmWall, { glow: [0.9, 1.6] })
    if (high) box(w, [-0.005, 0.005], [0, height], [0.004, 0.012], F.dressedStone)
  })
}

export function lantern(s: Sculptor, x: number, y: number, z: number): void {
  box(s, [x - 0.012, x + 0.012], [y - 0.015, y + 0.015], [z - 0.012, z + 0.012], P.bulb)
  box(s, [x - 0.016, x + 0.016], [y + 0.015, y + 0.022], [z - 0.016, z + 0.016], P.bronze)
}

/** Alternating long and short dressed stones up a corner. */
export function quoins(s: Sculptor, x: number, z: number, y: Span, step = 0.045): void {
  for (let i = 0, foot = y[0]; foot + step <= y[1] + 1e-6; i++, foot += step) {
    const [a, b] = i % 2 ? [0.028, 0.017] : [0.017, 0.028]
    box(s, [x - a, x + a], [foot + 0.002, foot + step - 0.002], [z - b, z + b], F.dressedStone)
  }
}

/** Three ranges round a cobbled yard. The clock tower stands over the middle of the back range. */
export function stables(s: Sculptor, high: boolean): void {
  const slates: Covering = { finish: F.stoneSlate, second: F.stoneSlateDark, lay: 'slates', pitch: high ? 0.034 : 0.075, lift: 0.006 }
  const { left, right, back, front } = YARD
  const outer = { left: left - DEPTH, right: right + DEPTH, back: back - DEPTH }
  box(s, [outer.left - 0.02, outer.right + 0.02], [0.06, GROUND], [outer.back - 0.02, front + 0.1], F.cobbles)
  // the back range stands clear of the carriage arch
  const middle = (left + right) / 2
  box(s, [outer.left, middle - 0.12], [GROUND, EAVES], [outer.back, back], F.honeyStone)
  box(s, [middle + 0.12, outer.right], [GROUND, EAVES], [outer.back, back], F.honeyStone)
  box(s, [outer.left, left], [GROUND, EAVES], [back, front], F.honeyStone)
  box(s, [right, outer.right], [GROUND, EAVES], [back, front], F.honeyStone)
  gableRoof(s, 'x', [outer.left, outer.right], [outer.back, back], EAVES, RISE, slates, RIDGE, { overhang: 0.025, ends: F.honeyStone })
  for (const x of [[outer.left, left], [right, outer.right]] as const) {
    gableRoof(s, 'z', x, [back - DEPTH / 2, front], EAVES, RISE, slates, RIDGE, { overhang: 0.025, ends: F.honeyStone })
    const centre = (x[0] + x[1]) / 2
    mullioned(s, [centre, front, 0], 0.18, 0.13, 0.09, high)
    mullioned(s, [centre, front, 0], 0.42, 0.06, 0.07, high)
    if (high) for (const corner of x) quoins(s, corner, front, [GROUND, EAVES])
    // a kneeler and coping finish each gable
    for (const side of [-1, 1]) {
      limb(s, new Vector3(centre + side * (DEPTH / 2 + 0.03), EAVES - 0.03, front + 0.012), new Vector3(centre, EAVES + RISE + 0.012, front + 0.012), 0.016, 0.016, 4, F.dressedStone)
    }
    const finial = new Vector3(centre, EAVES + RISE + 0.01, front + 0.012)
    limb(s, finial, finial.clone().add(new Vector3(0, 0.05, 0)), 0.014, 0.006, 6, F.dressedStone)
  }
  for (const z of [-0.8, -0.54, -0.28]) {
    looseBox(s, [left, z, Math.PI / 2], high)
    looseBox(s, [right, z, -Math.PI / 2], high)
    mullioned(s, [outer.right, z, Math.PI / 2], 0.18, 0.09, 0.07, high)
    if (high) mullioned(s, [outer.left, z, -Math.PI / 2], 0.18, 0.09, 0.07, high)
  }
  for (const x of [-0.84, 0.0]) looseBox(s, [x, back, 0], high)
  horseLookingOut(s, at(left - 0.055, GROUND, -0.54, 0.1, { yaw: Math.PI / 2 }), chestnut, high)
  horseLookingOut(s, at(0.02, GROUND, back - 0.055, 0.1), bay, high)
  for (const z of [-0.67, -0.41]) {
    lantern(s, left + 0.02, 0.29, z)
    lantern(s, right - 0.02, 0.29, z)
  }
  for (const x of [-1.15, -0.72, -0.1, 0.32]) mullioned(s, [x, outer.back, Math.PI], 0.18, 0.09, 0.07, high)
}
