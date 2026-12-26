import { CatmullRomCurve3, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { silhouette } from '../../kit/people/silhouette'
import { place } from '../../kit/placing/place'

const HALF = 0.105
const RAIL = 0.13

/** Runs a raised boardwalk along a plan: cross planks on bearers, posts with a handrail, low lamps by the way. */
export function boardwalk(s: Sculptor, plan: readonly (readonly [x: number, z: number])[], ground: number, high: boolean): (t: number) => Vector3 {
  const curve = new CatmullRomCurve3(plan.map(([x, z]) => new Vector3(x, ground + 0.035, z)))
  const length = curve.getLength()
  const frame = (t: number) => {
    const ahead = curve.getTangentAt(t)
    return { at: curve.getPointAt(t), across: new Vector3(ahead.z, 0, -ahead.x), yaw: Math.atan2(ahead.x, ahead.z) }
  }
  const planks = Math.round(length / (high ? 0.034 : 0.09))
  const deep = (length / planks) * 0.43
  for (let i = 0; i < planks; i++) {
    const { at, yaw } = frame((i + 0.5) / planks)
    box(s, [-HALF, HALF], [0, 0.012], [-deep, deep], i % 5 === 2 ? P.timberDark : P.teak, { matrix: place(at.x, at.y, at.z, yaw) })
  }
  const spans = Math.round(length / (high ? 0.2 : 0.26))
  for (const side of [-1, 1]) {
    const edge = (t: number, reach: number, y: number) => {
      const { at, across } = frame(t)
      return at.clone().addScaledVector(across, side * reach).setY(at.y + y)
    }
    for (let i = 0; i <= spans; i++) {
      const t = i / spans
      const foot = edge(t, HALF * 0.94, 0)
      box(s, [foot.x - 0.0075, foot.x + 0.0075], [ground - 0.04, foot.y + RAIL], [foot.z - 0.0075, foot.z + 0.0075], P.timberDark)
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) box(s, [foot.x - 0.0095, foot.x + 0.0095], [foot.y + 0.052, foot.y + 0.074], [foot.z - 0.0095, foot.z + 0.0095], P.bulb)
      if (i === spans) continue
      const next = (i + 1) / spans
      limb(s, edge(t, HALF * 0.7, -0.008), edge(next, HALF * 0.7, -0.008), 0.009, 0.009, 4, P.timberDark)
      limb(s, edge(t, HALF * 0.94, RAIL), edge(next, HALF * 0.94, RAIL), 0.0085, 0.0085, high ? 5 : 3, P.teak)
      if (high) limb(s, edge(t, HALF * 0.94, RAIL * 0.52), edge(next, HALF * 0.94, RAIL * 0.52), 0.005, 0.005, 4, P.timberDark)
    }
  }
  return (t) => curve.getPointAt(t).add(new Vector3(0, 0.012, 0))
}

/** The trailhead gate, standing open, with a carved board that needs no words. */
export function openGate(s: Sculptor): void {
  for (const x of [-0.16, 0.16]) {
    box(s, [x - 0.017, x + 0.017], [-0.03, 0.4], [-0.017, 0.017], P.timberDark, { bevel: 0.004 })
    box(s, [x - 0.022, x + 0.022], [0.27, 0.3], [-0.022, 0.022], P.bulb)
  }
  box(s, [-0.24, 0.24], [0.4, 0.425], [-0.022, 0.022], P.timberDark, { bevel: 0.004 })
  box(s, [-0.1, 0.1], [0.315, 0.385], [-0.007, 0.007], P.teak, { bevel: 0.003 })
  for (const x of [-0.07, 0.07]) box(s, [x - 0.002, x + 0.002], [0.38, 0.402], [-0.002, 0.002], P.bronze)
  // a tree cut into the board
  for (const [half, y] of [[0.022, 0.332], [0.016, 0.346], [0.01, 0.36]]) box(s, [-half, half], [y, y + 0.008], [0.006, 0.009], P.timberDark)
  // the leaf of the gate, folded back along the path
  const leafOf = place(-0.16, 0.05, -0.015, 1.8)
  for (const y of [0, 0.055, 0.11]) box(s, [0, 0.2], [y, y + 0.014], [-0.005, 0.005], P.teak, { matrix: leafOf })
  for (const x of [0.01, 0.1, 0.19]) box(s, [x - 0.006, x + 0.006], [-0.01, 0.135], [-0.004, 0.004], P.timberDark, { matrix: leafOf })
}

/** Everyone who is welcome to walk. */
export function walkers(s: Sculptor, along: (t: number) => Vector3): void {
  const party: [number, number, typeof P.linen][] = [[0.3, 0.125, P.upholstery], [0.33, 0.08, P.linen], [0.62, 0.12, P.plaster]]
  for (const [i, [t, height, coat]] of party.entries()) silhouette(s, along(t).add(new Vector3(i === 1 ? 0.045 : -0.02, 0, 0)), height, coat)
}
