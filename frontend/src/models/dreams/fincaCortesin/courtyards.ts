import { OctahedronGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { slope } from '../../kit/buildings/slope'
import { at } from '../../kit/placing/at'
import { sprayFoliage } from '../../kit/plants/sprays'
import { arcade } from '../../kit/shapes/cutout'
import * as F from './finishes'
import { gardenPalm } from './planting'
import { CLOISTER, GROUND, PATIO } from './hotel'
import { casement } from './openings'

const WALK = 0.12
const ARCADE_TOP = 0.215
const LEAN = 0.285

/** An orange tree in fruit, clipped to a ball. */
export function orangeTree(s: Sculptor, x: number, y: number, z: number, size: number, high: boolean, random: Random): void {
  const crown = new Vector3(x, y + size * 1.9, z)
  limb(s, new Vector3(x, y, z), crown, size * 0.14, size * 0.1, 5, P.bark)
  sprayFoliage(s, crown, new Vector3(size, size * 0.92, size), high ? 90 : 14, 0, F.orangeLeaf, random)
  const fruit = new OctahedronGeometry(size * 0.13)
  for (let i = 0; i < (high ? 14 : 5); i++) {
    const [turn, y1] = [i * 2.399, 0.75 - (i / 14) * 1.3]
    const r = Math.sqrt(1 - y1 * y1) * size * 1.02
    s.add(fruit, F.orange, at(crown.x + Math.cos(turn) * r, crown.y + y1 * size, crown.z + Math.sin(turn) * r))
  }
}

function fountain(s: Sculptor, x: number, z: number, high: boolean): void {
  const sides = high ? 16 : 8
  const drum = (r0: number, r1: number, y0: number, y1: number, finish = F.cloisterStone) => limb(s, new Vector3(x, GROUND + y0, z), new Vector3(x, GROUND + y1, z), r0, r1, sides, finish)
  drum(0.085, 0.085, 0, 0.04)
  drum(0.085, 0.072, 0.04, 0.041)
  drum(0.076, 0, 0.034, 0.035, P.poolWater)
  drum(0.02, 0.012, 0.03, 0.085)
  drum(0.012, 0.045, 0.085, 0.105)
  drum(0.042, 0, 0.101, 0.102, P.poolWater)
  drum(0.005, 0.002, 0.1, 0.14, F.limewash)
}

function cloister(s: Sculptor, high: boolean, random: Random): void {
  const { x, z } = CLOISTER
  const inner = { x: [x[0] + WALK, x[1] - WALK] as Span, z: [z[0] + WALK, z[1] - WALK] as Span }
  box(s, x, [0.07, GROUND], z, F.cloisterStone)
  const steps = high ? 9 : 3
  const run = { pier: 0.022, spring: 0.155, thickness: 0.018, steps, finish: F.limewash }
  const eave = 0.012
  for (const [i, wz] of inner.z.entries()) {
    arcade(s, [inner.x[0], wz], [inner.x[1], wz], GROUND, ARCADE_TOP, { ...run, bays: 5 })
    const edge = wz + (i ? -eave : eave)
    slope(s, [new Vector3(inner.x[0] + eave, ARCADE_TOP, edge), new Vector3(inner.x[1] - eave, ARCADE_TOP, edge), new Vector3(x[1], LEAN, z[i]), new Vector3(x[0], LEAN, z[i])], F.tiles(high))
  }
  for (const [i, wx] of inner.x.entries()) {
    arcade(s, [wx, inner.z[0]], [wx, inner.z[1]], GROUND, ARCADE_TOP, { ...run, bays: 8 })
    const edge = wx + (i ? -eave : eave)
    slope(s, [new Vector3(edge, ARCADE_TOP, inner.z[0] + eave), new Vector3(edge, ARCADE_TOP, inner.z[1] - eave), new Vector3(x[i], LEAN, z[1]), new Vector3(x[i], LEAN, z[0])], F.tiles(high))
  }
  // lamplight along the back of every walk
  for (const wz of z) box(s, x, [GROUND, 0.2], [wz - 0.004, wz + 0.004], P.warmWall, { glow: [0.2, 1.3] })
  for (const wx of x) box(s, [wx - 0.004, wx + 0.004], [GROUND, 0.2], z, P.warmWall, { glow: [0.2, 1.3] })
  const [cx, cz] = [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2]
  fountain(s, cx, cz, high)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const [tx, tz] = [cx + side * 0.13, cz + end * 0.27]
      box(s, [tx - 0.075, tx + 0.075], [GROUND, GROUND + 0.022], [tz - 0.13, tz + 0.13], F.orangeLeaf, { bevel: high ? 0.006 : 0 })
      orangeTree(s, tx, GROUND + 0.02, tz, 0.06, high, random)
    }
  }
  for (const wall of [-0.95, -0.7, -0.46]) casement(s, at(wall, 0.31, z[0], 1), 0.05, 0.08, high)
}

/** The narrow court: a still rill between palms, with bougainvillea down the walls. */
function patio(s: Sculptor, high: boolean, random: Random): void {
  const { x, z } = PATIO
  const middle = (x[0] + x[1]) / 2
  box(s, x, [0.07, GROUND], z, F.terracotta)
  box(s, [middle - 0.055, middle + 0.055], [GROUND, GROUND + 0.012], [z[0] + 0.16, z[1] - 0.16], F.cloisterStone)
  box(s, [middle - 0.038, middle + 0.038], [GROUND, GROUND + 0.015], [z[0] + 0.18, z[1] - 0.18], F.darkPool)
  for (const wz of [-0.98, -0.52, -0.1]) gardenPalm(s, new Vector3(middle + (wz === -0.52 ? 0.1 : -0.09), GROUND, wz), wz === -0.52 ? 0.62 : 0.52, high, random)
  for (const [bx, by, bz] of [[x[0] + 0.012, 0.34, -0.72], [x[0] + 0.02, 0.25, -0.64], [x[0] + 0.02, 0.17, -0.7], [x[1] - 0.012, 0.35, -0.28], [x[1] - 0.02, 0.26, -0.35], [x[1] - 0.02, 0.17, -0.3]]) {
    sprayFoliage(s, new Vector3(bx, by, bz), new Vector3(0.028, 0.055, 0.07), high ? 50 : 12, 0, F.blossom, random)
  }
  for (const wall of [0.02, 0.2]) casement(s, at(wall, 0.29, z[0], 1), 0.05, 0.09, high)
}

export function courtyards(s: Sculptor, high: boolean, random: Random): void {
  cloister(s, high, random)
  patio(s, high, random)
}
