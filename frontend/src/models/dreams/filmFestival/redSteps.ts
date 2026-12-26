import { Vector3 } from 'three'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facing, placer } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'
import { carpet, carpetEdge, render, steel } from './finishes'
import { CARPET, STAIR } from './stairPlan'

/** Twenty-four shallow steps, carpeted down the middle, between sloping white walls with steel rails. */
export function redSteps(s: Sculptor, high: boolean): void {
  const put = placer(s, 0)
  const count = high ? 24 : 12
  const { left, right, foot, head, ground, landing } = STAIR
  const run = (foot - head) / count
  const rise = (landing - ground) / count
  for (let i = 0; i < count; i++) {
    const front = foot - i * run
    const top = ground + (i + 1) * rise
    put([left, right], [Math.max(0.09, top - rise * 2.5), top], [front - run * 1.05, front], P.plaster)
    put([CARPET.left, CARPET.right], [top - rise, top + 0.004], [front - run, front + 0.004], carpet)
  }
  // landing, and the carpet on to the doors and out across the forecourt
  put([left, right], [0.09, landing], [-1.0, head], P.plaster)
  put([CARPET.left, CARPET.right], [landing, landing + 0.004], [-0.98, head], carpet)
  put([CARPET.left, CARPET.right], [0.1, 0.105], [foot, 1.28], carpet)
  for (const x of [CARPET.left, CARPET.right - 0.014]) put([x, x + 0.014], [0.105, 0.107], [foot + 0.01, 1.28], carpetEdge)

  // the sloping side walls, drawn from the side
  for (const x of [left - 0.05, right]) {
    const side = facing(x, 0, Math.PI / 2)
    upright(s, [[-foot - 0.06, 0.09], [-head, 0.09], [-head, landing + 0.1], [-foot - 0.06, ground + 0.1]], 0, 0.05, render, side)
  }
  const posts = high ? 9 : 5
  for (const x of [left - 0.025, right + 0.025]) {
    const at = (t: number, up: number) => new Vector3(x, ground + 0.1 + t * (landing - ground) + up, foot + 0.05 + t * (head - foot - 0.05))
    limb(s, at(0, 0.06), at(1, 0.06), 0.006, 0.006, 6, steel)
    for (let i = 0; i < posts; i++) limb(s, at(i / (posts - 1), -0.01), at(i / (posts - 1), 0.06), 0.004, 0.004, 5, steel)
  }
  // a small light set into every other step, along both edges of the carpet
  for (let i = 1; i < count; i += 2) {
    const z = foot - i * run + 0.0035
    const y = ground + i * rise
    for (const x of [CARPET.left - 0.03, CARPET.right + 0.018]) put([x, x + 0.012], [y + rise * 0.3, y + rise * 0.7], [z - 0.003, z], P.bulb)
  }
}
