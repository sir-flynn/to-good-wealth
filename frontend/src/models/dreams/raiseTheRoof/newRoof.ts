import { Matrix4, Vector3 } from 'three'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'
import { CHURCH_Z } from './plan'
import { newTimber } from './tuff'

const REACH = 0.9
const HALF = 0.36
const EAVES = 1.42
const RISE = 0.2
const PITCH = Math.atan2(RISE, HALF)
const SLOPE = Math.hypot(RISE, HALF)

interface Arm {
  /** Quarter turns from the front. */
  turn: number
  /** How far the boards have got, from the crossing (0) to the gable (1). */
  boarded: number
}

const ARMS: Arm[] = [{ turn: 0, boarded: 0 }, { turn: 1, boarded: 0 }, { turn: 2, boarded: 1 }, { turn: 3, boarded: 1 }]

/** One gabled arm of the cross, in its own frame: ridge along +z, starting where the roofs meet. */
function arm(s: Sculptor, { turn, boarded }: Arm, high: boolean): void {
  const at = new Matrix4().makeRotationY((turn * Math.PI) / 2).setPosition(0, 0, CHURCH_Z)
  const put = placer(s, 0, at)
  const bevelled = placer(s, high ? 0.004 : 0, at)
  bevelled([-0.013, 0.013], [EAVES + RISE - 0.036, EAVES + RISE], [0, REACH], newTimber)
  for (const side of [-1, 1]) {
    bevelled([side * HALF - 0.013, side * HALF + 0.013], [EAVES - 0.03, EAVES], [HALF - 0.013, REACH], newTimber)
    // masts stand clear of the church, with braces to the eaves
    const foot = new Vector3(side * HALF, 0.1, REACH - 0.03).applyMatrix4(at)
    const head = foot.clone().setY(EAVES - 0.02)
    limb(s, foot, head, 0.014, 0.012, high ? 8 : 5, newTimber)
    turned(s, [[0.034, 0], [0.034, 0.02], [0.016, 0.03]], foot, high ? 8 : 5, P.bronze)
    const inward = new Vector3(side * HALF, EAVES - 0.02, REACH - 0.2).applyMatrix4(at)
    limb(s, foot.clone().setY(EAVES - 0.2), inward, 0.007, 0.007, 4, newTimber)
    const across = new Vector3(side * (HALF - 0.17), EAVES - 0.02, REACH - 0.03).applyMatrix4(at)
    limb(s, foot.clone().setY(EAVES - 0.2), across, 0.007, 0.007, 4, newTimber)

    // slopes are laid out flat, then tipped; near the crossing they are cut back along the valley
    const slope = at.clone()
      .multiply(new Matrix4().makeTranslation(0, EAVES + RISE, 0))
      .multiply(new Matrix4().makeRotationZ(-side * PITCH))
    const tipped = placer(s, 0, slope)
    const valley = (along: number) => HALF * along + 0.004
    const span = (from: number, to: number) => (side > 0 ? [from * SLOPE, to * SLOPE] as const : [-to * SLOPE, -from * SLOPE] as const)
    const rafters = high ? 8 : 6
    for (let i = 0; i < rafters; i++) {
      const z = 0.05 + (i * (REACH - 0.06)) / (rafters - 1)
      tipped(span(0, Math.min(1.08, z / HALF)), [-0.018, -0.002], [z - 0.0055, z + 0.0055], newTimber)
    }
    const boards = high ? 11 : 6
    for (let i = 0; i < boards; i++) {
      const [from, to] = [(i / boards) * 1.12, ((i + 1) / boards) * 1.12]
      const start = Math.min(HALF, valley(to))
      const end = start + (REACH + 0.03 - start) * boarded
      if (boarded > 0) tipped(span(from, to + 0.012), [0.002 + (i % 2) * 0.004, 0.014 + (i % 2) * 0.004], [start, end], P.timberDeck)
    }
    // the first boards of the next arm, nailed along its eaves
    if (boarded === 0) tipped(span(0.96, 1.12), [-0.002, 0.01], [HALF, REACH * (side > 0 ? 0.98 : 0.72)], P.timberDeck)
  }
  put([-HALF, HALF], [EAVES - 0.03, EAVES - 0.006], [REACH - 0.043, REACH - 0.017], newTimber)
  put([-0.01, 0.01], [EAVES - 0.01, EAVES + RISE - 0.02], [REACH - 0.04, REACH - 0.02], newTimber)
  if (boarded === 1) put([-0.03, 0.03], [EAVES + RISE + 0.004, EAVES + RISE + 0.022], [0, REACH + 0.03], P.bronze)
  // a lantern under each gable
  const lamp = new Vector3(0, EAVES - 0.1, REACH - 0.03).applyMatrix4(at)
  turned(s, [[0.012, 0], [0.024, 0.012], [0.024, 0.044], [0.008, 0.056]], lamp, high ? 8 : 6, P.bulb)
  limb(s, lamp.clone().setY(EAVES - 0.046), lamp.clone().setY(EAVES - 0.02), 0.002, 0.002, 3, P.bronze)
}

/** A new roof the shape of the church, held above it on slim masts and still being boarded. */
export function newRoof(s: Sculptor, high: boolean): void {
  for (const each of ARMS) arm(s, each, high)
}
