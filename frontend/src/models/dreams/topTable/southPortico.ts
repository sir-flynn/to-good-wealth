import { Matrix4, Vector3 } from 'three'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { windowPane } from '../../kit/buildings/sashWindow'
import { facing, placer } from '../../kit/placing/placer'
import { arch, upright } from '../../kit/shapes/upright'
import { column } from '../../kit/turned/smooth'
import { bay, LEVEL, porticoShade, shadedWhite, WALL_Z, whitewash } from './facade'

/** Half width and depth of the bow, measured at the outside of the columns. */
const BOW = { across: 0.42, out: 0.36 } as const

/** A point on the bow; -1 is its left end, 1 its right, shrunk or grown by `extra`. */
function onBow(t: number, extra: number): PlanPoint {
  const a = (t * Math.PI) / 2
  return [Math.sin(a) * (BOW.across + extra), WALL_Z + Math.cos(a) * (BOW.out + extra)]
}

function halfRound(extra: number, segments: number): PlanPoint[] {
  const curve = Array.from({ length: segments + 1 }, (_, i) => onBow((i / segments) * 2 - 1, extra))
  return [...curve, [BOW.across + extra, WALL_Z - 0.02], [-BOW.across - extra, WALL_Z - 0.02]]
}

/** A rail that follows the bow, on slim uprights. */
function curvedRail(s: Sculptor, y: number, extra: number, height: number, high: boolean, iron: boolean): void {
  const segments = high ? 28 : 10
  const finish = iron ? P.bronze : whitewash
  const thick = iron ? 0.0035 : 0.009
  const at = (i: number, up: number) => {
    const [x, z] = onBow((i / segments) * 2 - 1, extra)
    return new Vector3(x, up, z)
  }
  const sides = high ? 4 : 3
  for (let i = 0; i < segments; i++) limb(s, at(i, y + height), at(i + 1, y + height), thick, thick, sides, finish)
  for (let i = 0; i <= segments; i++) limb(s, at(i, y), at(i, y + height), thick * 0.7, thick * 0.7, sides, finish)
}

/** The state floor is a storey up, so a pair of stairs curls down to the lawn from either side of the portico. */
function curlingStair(s: Sculptor, side: number, high: boolean): void {
  const treads = high ? 12 : 5
  const centre = new Vector3(side * 0.33, 0, -0.4)
  const at = (t: number, r: number, y: number) => {
    const a = side * (1.75 - t * 1.75)
    return new Vector3(centre.x + Math.sin(a) * r, y, centre.z + Math.cos(a) * r)
  }
  const inner = 0.11
  const outer = 0.215
  for (let i = 0; i < treads; i++) {
    const y = LEVEL.state - ((i + 1) * (LEVEL.state - LEVEL.grade)) / (treads + 1)
    const plan = ([[i, inner], [i + 1.02, inner], [i + 1.02, outer], [i, outer]] as const).map(([k, r]): PlanPoint => {
      const p = at(k / treads, r, 0)
      return [p.x, p.z]
    })
    prism(s, plan, 0.09, y, whitewash)
    const rails = high ? [inner + 0.004, outer - 0.004] : [outer - 0.004]
    for (const r of rails) limb(s, at((i + 0.5) / treads, r, y), at((i + 0.5) / treads, r, y + 0.055), 0.0025, 0.0025, 4, P.bronze)
    const fall = (LEVEL.state - LEVEL.grade) / (treads + 1)
    if (i < treads - 1) for (const r of rails) {
      limb(s, at((i + 0.5) / treads, r, y + 0.055), at((i + 1.5) / treads, r, y - fall + 0.055), 0.004, 0.004, 4, P.bronze)
    }
  }
}

/** The bowed portico: arches below, six tall columns, the Truman balcony slung between them. */
export function southPortico(s: Sculptor, high: boolean): void {
  const segments = high ? 24 : 10
  // the house's own wall bows out behind the columns
  prism(s, halfRound(-0.13, segments), 0.08, LEVEL.cornice, porticoShade)
  for (const [t, wide] of [[-0.52, true], [0, false], [0.52, true]] as const) {
    const [x, z] = onBow(t, -0.133)
    const angle = Math.atan2(Math.sin((t * Math.PI) / 2) / (BOW.across - 0.133), Math.cos((t * Math.PI) / 2) / (BOW.out - 0.133))
    const face = facing(x, z, angle)
    bay(s, face, 0, wide, high)
  }

  // the ground floor arcade carries the portico floor
  prism(s, halfRound(0.035, segments), LEVEL.state - 0.04, LEVEL.state, whitewash)
  const piers = [-0.86, -0.52, -0.175, 0.175, 0.52, 0.86]
  for (const t of piers) {
    const [x, z] = onBow(t, -0.005)
    const pier = placer(s, 0, facing(x, z, (t * Math.PI) / 2))
    pier([-0.036, 0.036], [0.09, LEVEL.state - 0.03], [-0.035, 0.028], whitewash)
    if (high) for (const y of [0.14, 0.19, 0.24]) pier([-0.037, 0.037], [y - 0.002, y + 0.002], [0, 0.029], shadedWhite)
    column(s, new Vector3(x, LEVEL.state, z), LEVEL.cornice - LEVEL.state, 0.027, whitewash, high)
  }
  const door = facing(0, WALL_Z + BOW.out - 0.128, 0)
  upright(s, arch(0, 0.1, 0.1, 0.17, high ? 10 : 5), 0, 0.006, windowPane, door)

  // the balcony, its iron rail, and the entablature and balustrade above
  prism(s, halfRound(-0.022, segments), LEVEL.upper - 0.012, LEVEL.upper + 0.008, whitewash)
  curvedRail(s, LEVEL.upper + 0.008, -0.03, 0.06, high, true)
  curvedRail(s, LEVEL.state, -0.01, 0.055, high, true)
  prism(s, halfRound(-0.03, segments), LEVEL.cornice - 0.006, LEVEL.cornice - 0.002, P.warmCeiling)
  prism(s, halfRound(0.03, segments), LEVEL.cornice - 0.002, LEVEL.cornice + 0.012, whitewash)
  prism(s, halfRound(0.055, segments), LEVEL.cornice + 0.012, LEVEL.cornice + 0.032, whitewash)
  curvedRail(s, LEVEL.cornice + 0.032, 0.02, 0.075, high, false)

  for (const side of [-1, 1]) curlingStair(s, side, high)
  // the great lantern that hangs in the middle of the portico
  const lantern = placer(s, 0, new Matrix4().setPosition(0, 0, WALL_Z + 0.31))
  lantern([-0.014, 0.014], [0.5, 0.545], [-0.014, 0.014], P.bulb)
  lantern([-0.002, 0.002], [0.545, LEVEL.upper], [-0.002, 0.002], P.bronze)
}
