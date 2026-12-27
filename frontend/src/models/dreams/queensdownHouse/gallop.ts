import { Vector3 } from 'three'
import { bay, chestnut, grey, horse } from '../../kit/horses/horse'
import type { Coat, HorsePose } from '../../kit/horses/horse'
import { rider } from '../../kit/horses/rider'
import type { Pose } from '../../kit/people/jointed'
import { at } from '../../kit/placing/at'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import type { PlanPoint } from '../../sculpt/prism'
import { offset, smooth } from '../../sculpt/ribbon'
import type { Sculptor } from '../../sculpt/Sculptor'
import { drape } from './downs'
import * as F from './finishes'
import { lie } from './plan'

const ROUTE: PlanPoint[] = [[-1.425, 1.03], [-1.2, 1.035], [-0.75, 1.075], [-0.1, 1.06], [0.5, 0.95], [0.96, 0.7], [1.24, 0.5], [1.425, 0.46]]
const HALF = 0.15

/** The route in even steps, so that posts and panels are as long on the bend as on the straight. */
function even(steps: number): PlanPoint[] {
  const fine = smooth(ROUTE, 400)
  const run = [0]
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
  const total = run[run.length - 1]
  return Array.from({ length: steps + 1 }, (_, i) => fine[Math.max(0, run.findIndex((length) => length >= (total * i) / steps - 1e-9))])
}

/** Gathered: hind legs under the body, the leading foreleg reaching. */
const gathered: HorsePose = {
  crest: [1.66, 0.98], poll: [1.86, 1.34], muzzle: [1.42, 1.72],
  fore: [[[0.82, 0.96], [0.5, 1.14], [0.42, 1.28]], [[0.72, 0.82], [0.42, 0.58], [0.38, 0.46]]],
  hind: [[[0.6, -0.42], [0.26, -0.16], [0.14, -0.04]], [[0.56, -0.62], [0.18, -0.42], [0.02, -0.32]]],
  tail: [[1.42, -1.12], [1.12, -1.5]],
}

/** At full stretch, hind legs pushing off behind. */
const stretched: HorsePose = {
  crest: [1.6, 1.02], poll: [1.74, 1.42], muzzle: [1.36, 1.84],
  fore: [[[0.86, 1.02], [0.58, 1.34], [0.5, 1.5]], [[0.6, 0.72], [0.24, 0.86], [0.08, 0.98]]],
  hind: [[[0.66, -0.96], [0.32, -1.24], [0.2, -1.32]], [[0.62, -0.84], [0.22, -1.02], [0.04, -1.04]]],
  tail: [[1.44, -1.16], [1.2, -1.58]],
}

/** Up out of the saddle, hands low on the neck. */
const forward: Pose = {
  hips: [0, 1.98, -0.1], chest: [0, 2.16, 0.36], head: [0, 2.36, 0.62], knee: [0.31, 1.62, 0.3], foot: [0.32, 1.22, 0.02],
  elbow: [0.27, 1.88, 0.5], hand: [0.09, 1.74, 0.82],
}

const darkBay: Coat = { body: finish('#5f4038', 0.5), points: finish('#33262f', 0.6), mane: finish('#2a2029', 0.8) }
const silk = (hex: string) => finish(hex, 0.7)

interface Work {
  /** How far along the gallop, and how far across. */
  along: number
  across: number
  coat: Coat
  pose: HorsePose
  jacket: Finish
  cap: Finish
}

const STRING: Work[] = [
  { along: 0.79, across: 0.04, coat: darkBay, pose: stretched, jacket: silk('#7d3644'), cap: silk('#e6cfa0') },
  { along: 0.645, across: -0.05, coat: chestnut, pose: gathered, jacket: silk('#4f6d8f'), cap: silk('#e8dce3') },
  { along: 0.5, across: 0.05, coat: grey, pose: stretched, jacket: silk('#53336d'), cap: silk('#c98a4a') },
  { along: 0.355, across: -0.05, coat: bay, pose: gathered, jacket: silk('#5d7a5c'), cap: silk('#e6cfa0') },
  { along: 0.21, across: 0.04, coat: darkBay, pose: stretched, jacket: silk('#b06a4c'), cap: silk('#53336d') },
]

/** White running rail, draped over the ground on raking posts. */
function runningRail(s: Sculptor, line: readonly PlanPoint[], out: number, high: boolean): void {
  const head = (p: PlanPoint) => new Vector3(p[0], lie(...p) + 0.1, p[1])
  const feet = offset(line, out * 0.022)
  for (let i = 0; i < line.length; i++) {
    if (i > 0) limb(s, head(line[i - 1]), head(line[i]), 0.0062, 0.0062, high ? 4 : 3, F.rail)
    const [x, z] = feet[i]
    if (high || i % 2 === 0) limb(s, new Vector3(x, lie(x, z) - 0.01, z), head(line[i]), 0.0045, 0.0045, high ? 4 : 3, F.rail)
  }
}

/** The gallop that climbs past the garden, with this morning's string going up it. */
export function gallop(s: Sculptor, high: boolean): void {
  const route = even(high ? 36 : 18)
  drape(s, route, -HALF, HALF, 0.0065, F.gallopSand, 2)
  for (const side of [-1, 1]) runningRail(s, offset(even(high ? 20 : 16), side * (HALF + 0.015)), side, high)

  const fine = even(200)
  for (const { along, across, coat, pose, jacket, cap } of high ? STRING : STRING.slice(0, 4)) {
    const i = Math.round(along * 200)
    const [x, z] = offset(fine, across)[i]
    const [ax, az] = fine[i - 3]
    const [bx, bz] = fine[i + 3]
    const climb = Math.atan2(lie(bx, bz) - lie(ax, az), Math.hypot(bx - ax, bz - az))
    const place = at(x, lie(x, z) + 0.007, z, 0.098, { yaw: Math.atan2(bx - ax, bz - az), pitch: -climb })
    horse(s, place, pose, coat, high)
    rider(s, place, forward, high, { coat: jacket, hat: cap })
  }
}
