import { facing, placer } from '../../kit/placing/placer'
import { sashWindow } from '../../kit/buildings/sashWindow'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { cornice, pediment, pilaster, rustication, sash } from './details'
import * as F from './finishes'
import { BACK, CORNICE, GROUND, HALF, LOWER, UPPER } from './plan'

/** Each bow is part of a circle, turning `sweep` radians either side of its middle, with three flat faces. */
const BOW = { r: 0.27, top: 0.48, sweep: 0.873, faces: 3 }
/** How far the circle's centre sits inside the wall. */
const INSET = BOW.r * Math.cos(BOW.sweep)

/** The bow's outline, grown by `by`, sweeping out from the wall towards -z. */
function bowPlan(x: number, by: number, finer: number): PlanPoint[] {
  const steps = BOW.faces * finer
  const curve = Array.from({ length: steps + 1 }, (_, i): PlanPoint => {
    const a = BOW.sweep * ((2 * i) / steps - 1)
    return [x + Math.sin(a) * (BOW.r + by), BACK + INSET - Math.cos(a) * (BOW.r + by)]
  })
  const half = Math.sin(BOW.sweep) * (BOW.r + by)
  return [[x - half, BACK + 0.03], ...curve, [x + half, BACK + 0.03]]
}

/** A curved bay with doors to the terrace, and the balcony of the room above on its roof. */
function bow(s: Sculptor, x: number, high: boolean): void {
  const finer = high ? 3 : 1
  prism(s, bowPlan(x, 0, 1), 0.06, BOW.top, F.redBrick)
  prism(s, bowPlan(x, 0.022, finer), BOW.top - 0.022, BOW.top, F.portland)
  prism(s, bowPlan(x, 0.004, finer), BOW.top, BOW.top + 0.055, F.redBrick)
  prism(s, bowPlan(x, 0.012, finer), BOW.top + 0.055, BOW.top + 0.064, F.lead)
  const turn = (BOW.sweep * 2) / BOW.faces
  const reach = BOW.r * Math.cos(turn / 2)
  for (const a of [-turn, 0, turn]) {
    const face = facing(x + Math.sin(a) * reach, BACK + INSET - Math.cos(a) * reach, Math.PI - a)
    const doors = a === 0
    sash(s, face, 0, doors ? { y: GROUND + 0.03, height: 0.29 } : LOWER, high, { width: doors ? 0.1 : 0.078, panes: doors ? 4 : 3 })
  }
  // four tall lights open on to the balcony
  const wall = facing(0, BACK, Math.PI)
  for (const across of [-0.111, -0.037, 0.037, 0.111]) {
    sashWindow(s, wall, { x: across - x, y: UPPER.y - 0.015, width: 0.06, height: 0.25, frame: F.sash, bars: high ? [1, 3] : [0, 1], plain: true })
  }
}

/** The side that looks down the lawn: three bows, a smaller pediment and the stone terrace with its iron railing. */
export function gardenFront(s: Sculptor, high: boolean): void {
  const face = facing(0, BACK, Math.PI)
  for (const x of [-0.72, 0, 0.72]) bow(s, x, high)
  for (const x of [-0.355, 0.355]) for (const floor of [LOWER, UPPER]) sash(s, face, x, floor, high, { width: 0.1 })
  for (const x of [-0.465, -0.25, 0.25, 0.465]) pilaster(s, face, x, [GROUND, CORNICE - 0.05], high)
  for (const side of [-1, 1] as const) rustication(s, face, side * HALF, side > 0 ? -1 : 1, [GROUND, CORNICE - 0.06], high)
  cornice(s, face, [-HALF, HALF], CORNICE, high)
  pediment(s, facing(0, BACK - 0.02, Math.PI), 0.27, CORNICE, 1.1, 0.2, high)

  const put = placer(s, high ? 0.003 : 0)
  put([-1.2, 1.2], [0.06, GROUND + 0.02], [BACK - 0.24, BACK + 0.02], P.paleStone)
  put([-0.28, 0.28], [0.06, GROUND + 0.01], [BACK - 0.27, BACK - 0.24], F.portland)
  const posts = high ? 24 : 7
  for (const [from, to] of [[-1.19, -0.3], [0.3, 1.19]]) {
    const z = BACK - 0.232
    for (const y of [0.075, 0.03]) put([from, to], [GROUND + y, GROUND + y + 0.004], [z - 0.002, z + 0.002], P.bronze, { bevel: 0 })
    for (let i = 0; i <= posts; i++) {
      const x = from + ((to - from) * i) / posts
      put([x - 0.0016, x + 0.0016], [GROUND + 0.02, GROUND + 0.078], [z - 0.0016, z + 0.0016], P.bronze, { bevel: 0 })
    }
  }
}
