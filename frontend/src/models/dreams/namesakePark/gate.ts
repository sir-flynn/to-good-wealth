import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import { revolve } from '../../kit/turned/creased'
import type { Sculptor } from '../../sculpt/Sculptor'
import { brass, ironwork } from './finishes'

const HALF = 0.27
const PIER = 0.055
const HEIGHT = 0.46

function railing(s: Sculptor, from: PlanPoint, to: PlanPoint, ground: number, bars: number, top: (t: number) => number): void {
  const at = (t: number, y: number) => new Vector3(from[0] + (to[0] - from[0]) * t, ground + y, from[1] + (to[1] - from[1]) * t)
  for (const y of [0.03, 0.17]) limb(s, at(0, y), at(1, y), 0.0065, 0.0065, 3, ironwork)
  for (let i = 0; i <= bars; i++) {
    const t = i / bars
    limb(s, at(t, 0.01), at(t, top(t)), 0.0048, 0.0048, 3, ironwork)
    limb(s, at(t, top(t)), at(t, top(t) + 0.022), 0.009, 0.0005, 3, ironwork)
  }
}

/** Boundary railings on a low kerb, either side of the way in. */
export function boundary(s: Sculptor, z: number, ground: number, high: boolean): void {
  for (const side of [-1, 1]) {
    const [x0, x1] = [side * (HALF + PIER), side * 1.4]
    box(s, [Math.min(x0, x1), Math.max(x0, x1)], [ground - 0.02, ground + 0.03], [z - 0.025, z + 0.025], P.sandstone, { bevel: high ? 0.006 : 0 })
    railing(s, [x0, z], [x1, z], ground + 0.02, high ? 26 : 11, () => 0.2)
  }
}

/** Sandstone piers, gates standing open, and a lantern over the arch. The name is only a small plate on one pier. */
export function parkGate(s: Sculptor, z: number, ground: number, high: boolean): void {
  const bevel = high ? 0.008 : 0
  for (const side of [-1, 1]) {
    const x = side * HALF
    const tier = (half: number, y0: number, y1: number, material = P.sandstone) =>
      box(s, [x - half, x + half], [ground + y0, ground + y1], [z - half, z + half], material, { bevel })
    tier(PIER + 0.014, -0.02, 0.07)
    tier(PIER, 0.06, HEIGHT - 0.05)
    tier(PIER + 0.016, HEIGHT - 0.05, HEIGHT - 0.02, P.paleStone)
    tier(PIER - 0.012, HEIGHT - 0.02, HEIGHT, P.paleStone)
    const ball: [number, number][] = [[0.012, 0], [0.012, 0.014], [0.03, 0.028], [0.038, 0.05], [0.03, 0.072], [0.001, 0.088]]
    revolve(s, ball, high ? 12 : 7, P.paleStone, new Matrix4().setPosition(x, ground + HEIGHT, z))
    // each leaf stands open into the park, tallest at its hinge
    const inner = side * (HALF - PIER)
    railing(s, [inner, z - 0.03], [side * (HALF - 0.02), z - 0.24], ground, high ? 8 : 5, (t) => 0.31 - 0.07 * t)
  }

  const pieces = high ? 12 : 6
  for (const [rise, r] of [[0.17, 0.008], [0.13, 0.006]]) {
    const at = (i: number) => {
      const angle = (i / pieces) * Math.PI
      return new Vector3(-Math.cos(angle) * (HALF - 0.03), ground + HEIGHT - 0.06 + Math.sin(angle) * rise, z)
    }
    for (let i = 0; i < pieces; i++) limb(s, at(i), at(i + 1), r, r, 4, ironwork)
  }
  const lantern = new Matrix4().setPosition(0, ground + HEIGHT + 0.11, z)
  revolve(s, [[0.01, 0], [0.018, 0.012], [0.032, 0.07]], 6, P.bulb, lantern)
  revolve(s, [[0.04, 0.07], [0.018, 0.095], [0.006, 0.1], [0.001, 0.125]], 6, ironwork, lantern)

  const face = z + PIER
  const [x, y] = [HALF, ground + 0.27]
  box(s, [x - 0.036, x + 0.036], [y - 0.021, y + 0.021], [face - 0.001, face + 0.005], brass)
  if (high) {
    box(s, [x - 0.024, x + 0.024], [y + 0.003, y + 0.009], [face + 0.004, face + 0.0065], ironwork)
    box(s, [x - 0.015, x + 0.015], [y - 0.01, y - 0.006], [face + 0.004, face + 0.0065], ironwork)
  }
}
