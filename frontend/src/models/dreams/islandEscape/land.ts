import { MathUtils, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish, PATTERN } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { smooth } from '../../kit/shapes/hull'
import { blend, surface } from '../../kit/shapes/surface'

export const LEVEL = 0.12
const EDGE = 1.426 // just outside the water

const jungle = finish('#4c5b49', 0.95)
const jungleLight = finish('#6d7a5a', 0.95)
const basalt = finish('#77687f', 0.9, { pattern: PATTERN.stone })
const basaltDark = finish('#54475f', 0.9, { pattern: PATTERN.stone })
const sand = finish('#d9c3b4', 0.95)
const wetSand = finish('#b59c98', 0.7)

const CENTRE = { x: -0.18, z: -0.98 }
const REACH = { x: 1.16, z: 0.42 }
const PEAK = { x: -0.16, z: -1.0 }

/** The great block of Otemanu: a sheer wall on its left, a long shoulder falling away on its right. */
function monolith(x: number, z: number): number {
  const dx = x - PEAK.x + 0.03 * Math.sin(z * 31)
  const wall = smooth(-0.2, -0.135, dx)
  const shoulder = 1 - 0.22 * smooth(-0.06, 0.14, dx) - 0.78 * smooth(0.1, 0.46, dx)
  const thickness = smooth(0.27, 0.12, Math.abs(z - PEAK.z) + 0.02 * Math.sin(x * 37))
  return wall * Math.max(0, shoulder) * thickness
}

/** The lower, broken crest beside it, split by a deep notch. */
function crest(x: number, z: number): number {
  const across = smooth(0.2, 0.08, Math.abs(z - PEAK.z - 0.02))
  const tooth = (at: number, half: number) => smooth(half, half * 0.35, Math.abs(x - at))
  return across * Math.max(tooth(-0.42, 0.09), 0.86 * tooth(-0.55, 0.09), 0.6 * tooth(-0.7, 0.13))
}

export function islandHeight(x: number, z: number): number {
  const [dx, dz] = [(x - CENTRE.x) / REACH.x, (z - CENTRE.z) / REACH.z]
  const far = Math.hypot(dx, dz)
  if (far >= 1) return LEVEL - 0.05
  const turn = Math.atan2(dz, dx)
  const gullies = 1 + (0.26 * Math.sin(turn * 11 + far * 3) + 0.12 * Math.sin(turn * 17 - far * 5)) * smooth(0.1, 0.5, far) * smooth(1, 0.8, far)
  const skirt = 0.05 * smooth(1, 0.93, far) + 0.56 * (1 - far) ** 1.05 * gullies
  const rock = 0.018 * Math.sin(x * 43 + z * 17) * Math.sin(z * 39)
  const top = smooth(1, 0.6, far)
  return LEVEL - 0.03 + 0.03 * smooth(1, 0.97, far) + skirt + top * Math.max(monolith(x, z) * (0.66 + rock), crest(x, z) * (0.3 + rock))
}

/** A spot on the main island: how far round it, and how far out from the middle, from 0 to 1. */
export const onIsland = (turn: number, far: number) => {
  const [x, z] = [CENTRE.x + REACH.x * far * Math.cos(turn), CENTRE.z + REACH.z * far * Math.sin(turn)]
  return new Vector3(x, islandHeight(x, z), z)
}

const slopeAt = (height: (x: number, z: number) => number, x: number, z: number) =>
  Math.hypot(height(x + 0.012, z) - height(x - 0.012, z), height(x, z + 0.012) - height(x, z - 0.012)) / 0.024

/** Bare rock where it is steep, forest where trees can hold, sand along the shore. */
function ground(x: number, z: number): Finish {
  const y = islandHeight(x, z)
  const mottled = 0.5 + 0.3 * Math.sin(x * 17 + 3 * Math.sin(z * 9)) + 0.2 * Math.sin(z * 43 + 4 * Math.sin(x * 7))
  const green = blend(jungle, jungleLight, mottled)
  const rock = blend(basalt, basaltDark, 0.5 + 0.5 * Math.sin(x * 61 + 2 * Math.sin(y * 14)))
  const bare = smooth(1.5, 2.6, slopeAt(islandHeight, x, z)) * smooth(0.4, 0.55, y)
  const cover = bare > 0.5 ? blend(rock, green, 1 - bare) : blend(green, rock, bare)
  return y < LEVEL + 0.045 ? blend(sand, green, (y - LEVEL - 0.022) / 0.02) : cover
}

export function mountain(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  // rings round the middle of the island, so the shore is one smooth line and the peak gets the finest detail
  surface(s, high ? 58 : 36, high ? 25 : 14, (u, v) => onIsland(-u * Math.PI * 2, 1 - v), (_u, _v, point) => ground(point.x, point.z))
}

/** The low sand island in the near corner, where the hammock hangs. */
export function motuHeight(x: number, z: number): number {
  const far = Math.hypot((x - 1.5) / 1.02, (z - 1.42) / 1.0) + 0.05 * Math.sin(Math.atan2(z - 1.5, x - 1.5) * 7)
  return LEVEL - 0.02 + 0.085 * smooth(1.02, 0.55, far)
}

export function motu(s: Sculptor, detail: Detail): void {
  const panels = detail === 'high' ? 24 : 12
  const x = (t: number) => MathUtils.lerp(0.4, EDGE, t)
  const z = (t: number) => MathUtils.lerp(0.36, EDGE, t)
  surface(s, panels, panels, (u, v) => {
    const y = motuHeight(x(v), z(u))
    const limit = y > LEVEL ? EDGE : EDGE - 0.02 // sand under the water stays inside it
    return new Vector3(Math.min(x(v), limit), y, Math.min(z(u), limit))
  }, (_u, _v, at) => blend(wetSand, sand, (at.y - LEVEL) / 0.02))
  // the sand shows at the edge of the plinth only where it stands above the water
  const cut = (px: number, pz: number, v: number) => {
    const top = motuHeight(px, pz)
    return new Vector3(px, 0.06 + (top > LEVEL ? top - 0.06 : 0) * v, pz)
  }
  surface(s, panels, 1, (u, v) => cut(x(u), EDGE, v), wetSand)
  surface(s, panels, 1, (u, v) => cut(EDGE, z(u), v), wetSand, { flip: true })
}
