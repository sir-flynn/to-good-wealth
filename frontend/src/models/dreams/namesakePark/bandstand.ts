import { Matrix4, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import { revolve } from '../../kit/turned/creased'
import { Sculptor } from '../../sculpt/Sculptor'
import { wall } from '../../sculpt/wall'
import { brick, copperRoof, ironwork } from './finishes'

const SIDES = 8
const TIERS = [0.46, 0.42, 0.38]
const TIER = 0.035
export const FLOOR = TIERS.length * TIER
const EAVES = FLOOR + 0.42
const RING = 0.335

const corner = (i: number, radius: number): PlanPoint => {
  const angle = ((i + 0.5) / SIDES) * Math.PI * 2
  return [Math.sin(angle) * radius, Math.cos(angle) * radius]
}
const octagon = (radius: number) => Array.from({ length: SIDES }, (_, i) => corner(i, radius))

/** The lacy bracket between two columns: a shallow arch hung from the eaves. */
function valance(s: Sculptor, from: PlanPoint, to: PlanPoint, high: boolean): void {
  wall(s, from, to, [EAVES - 0.03, EAVES], 0.012, P.plaster)
  const pieces = high ? 8 : 4
  const at = (t: number) => new Vector3(from[0] + (to[0] - from[0]) * t, EAVES - 0.03 - 0.085 * (2 * t - 1) ** 2, from[1] + (to[1] - from[1]) * t)
  for (let i = 0; i < pieces; i++) limb(s, at(i / pieces), at((i + 1) / pieces), 0.006, 0.006, 4, P.plaster)
  if (!high) return
  for (const t of [0.08, 0.16, 0.25, 0.75, 0.84, 0.92]) {
    const foot = at(t)
    limb(s, foot, new Vector3(foot.x, EAVES - 0.025, foot.z), 0.004, 0.004, 3, P.plaster)
  }
}

function balustrade(s: Sculptor, from: PlanPoint, to: PlanPoint, bars: number): void {
  for (const y of [0.03, 0.125]) wall(s, from, to, [FLOOR + y, FLOOR + y + 0.012], 0.012, P.plaster)
  for (let i = 1; i < bars; i++) {
    const t = i / bars
    const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    limb(s, new Vector3(x, FLOOR + 0.035, z), new Vector3(x, FLOOR + 0.13, z), 0.004, 0.004, 3, P.plaster)
  }
}

/** An octagonal cast-iron bandstand of the kind Glasgow's foundries sent to parks everywhere: stepped base, slim columns, ogee roof. */
export function bandstand(into: Sculptor, place: Matrix4, high: boolean): void {
  const s = new Sculptor()
  const plate = (radius: number, y0: number, y1: number, finish: Finish) => prism(s, octagon(radius), y0, y1, finish)
  TIERS.forEach((radius, i) => plate(radius, i ? i * TIER : -0.01, (i + 1) * TIER, i % 2 ? P.paleStone : P.sandstone))
  plate(0.33, FLOOR, FLOOR + 0.004, P.warmFloor)

  for (let i = 0; i < SIDES; i++) {
    const [x, z] = corner(i, RING)
    const column = new Matrix4().setPosition(x, FLOOR, z)
    revolve(s, [[0.011, 0.1], [0.0095, 0.33], [0.018, 0.36], [0.02, 0.42]], high ? 8 : 4, P.plaster, column)
    revolve(s, [[0.022, 0], [0.022, 0.03], [0.017, 0.04], [0.017, 0.14], [0.021, 0.15], [0.009, 0.16]], high ? 8 : 4, brick, column)
    const next = corner(i + 1, RING)
    valance(s, [x, z], next, high)
    // the side facing the gate stays open for the steps
    if (i !== SIDES - 1) balustrade(s, [x, z], next, high ? 9 : 5)
  }

  plate(0.39, EAVES, EAVES + 0.02, ironwork)
  plate(0.35, EAVES - 0.006, EAVES + 0.001, P.warmCeiling)
  const eighth = new Matrix4().makeRotationY(Math.PI / SIDES).setPosition(0, EAVES + 0.02, 0)
  const ogee: [number, number][] = [[0.42, 0], [0.352, 0.022], [0.344, 0.06], [0.315, 0.112], [0.255, 0.158], [0.17, 0.196], [0.09, 0.232], [0.045, 0.28], [0.022, 0.34]]
  revolve(s, ogee, SIDES, copperRoof, eighth)
  revolve(s, [[0.022, 0.34], [0.03, 0.352], [0.012, 0.366], [0.02, 0.385], [0.006, 0.405], [0.001, 0.47]], 6, P.bronze, eighth)
  const ribs = high ? ogee.length - 1 : 4
  const step = (ogee.length - 1) / ribs
  for (let i = 0; i < SIDES; i++) {
    for (let k = 0; k < ribs; k++) {
      const point = (n: number) => {
        const [radius, y] = ogee[n * step]
        const [x, z] = corner(i, radius)
        return new Vector3(x, EAVES + 0.022 + y, z)
      }
      limb(s, point(k), point(k + 1), 0.006, 0.006, 3, ironwork)
    }
  }
  revolve(s, [[0.001, -0.07], [0.022, -0.055], [0.022, -0.035], [0.004, -0.02], [0.004, 0]], 6, P.bulb, new Matrix4().setPosition(0, EAVES, 0))
  into.append(s, place)
}
