import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { hull, smooth } from '../../kit/shapes/hull'
import type { HullShape } from '../../kit/shapes/hull'
import { surface } from '../../kit/shapes/surface'

export const mahogany = finish('#87503f', 0.16)
const mahoganyDark = finish('#693c37', 0.2)
const hide = finish('#d9c6c0', 0.6)
const screen = finish('#b9a9c6', 0.05)

export const GOZZO = 5.6
export const RUNABOUT = 8.4

const gozzoShape: HullShape = {
  side: (t, h) => 0.98 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.62 * (0.72 + 0.28 * h),
  sheer: (t) => 0.62 + 0.75 * (2 * t - 1) ** 4 + 0.12 * t,
  x: (t, h) => GOZZO * (0.5 + (t - 0.5) * (0.88 + 0.12 * h)),
}

/** The double ended fishing boat of the Ligurian coast, white with a coloured top strake. */
export function gozzo(s: Sculptor, detail: Detail, strake: Finish): void {
  const high = detail === 'high'
  hull(s, gozzoShape, [
    { from: () => -0.15, to: (t) => gozzoShape.sheer(t) - 0.2, rows: 1, finish: P.hullWhite },
    { from: (t) => gozzoShape.sheer(t) - 0.2, to: gozzoShape.sheer, rows: 1, finish: strake },
  ], high ? 14 : 8, 0.35, P.teak)
  for (const [x, half] of [[1.5, 0.72], [2.8, 0.9], [4, 0.74]]) box(s, [x - 0.14, x + 0.14], [0.52, 0.6], [-half, half], P.timberDark)
  box(s, [GOZZO - 0.2, GOZZO - 0.06], [0.6, 1.75], [-0.06, 0.06], P.timberDark)
}

const runaboutShape: HullShape = {
  side: (t, h) => 1.25 * (0.78 + 0.22 * smooth(0, 0.4, t)) * Math.max(0, 1 - Math.max(0, (t - 0.5) / 0.5) ** 2.6) * (0.8 + 0.2 * h),
  sheer: (t) => 0.72 + 0.32 * smooth(0.2, 1, t),
  x: (t, h) => RUNABOUT * t - 1.1 * (1 - h) * smooth(0.7, 1, t) + 0.25 * h * (1 - smooth(0, 0.1, t)),
}

/** A varnished mahogany runabout with a wrapped windscreen and a sunbathing pad over the engines. */
export function runabout(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  hull(s, runaboutShape, [
    { from: () => -0.2, to: () => 0.14, rows: 1, finish: hide },
    { from: () => 0.14, to: runaboutShape.sheer, rows: 2, finish: mahogany },
  ], high ? 20 : 10, 0, mahogany)
  const y = 0.86
  // pale caulking lines along the deck, then the cockpit
  for (const z of [-0.5, 0, 0.5]) box(s, [4.9, 7.4 - Math.abs(z) * 1.2], [y - 0.05, y + 0.075], [z - 0.025, z + 0.025], hide)
  box(s, [2.6, 4.7], [y - 0.3, y + 0.05], [-0.88, 0.88], mahoganyDark)
  box(s, [0.6, 2.5], [y - 0.2, y + 0.08], [-0.85, 0.85], hide, { bevel: high ? 0.06 : 0 })
  for (const z of [-0.45, 0.45]) {
    box(s, [3.6, 4], [y, y + 0.28], [z - 0.34, z + 0.34], hide)
    box(s, [3.5, 3.65], [y, y + 0.55], [z - 0.34, z + 0.34], hide)
  }
  box(s, [2.65, 2.85], [y, y + 0.5], [-0.8, 0.8], hide)
  // the screen wraps round the front of the cockpit and leans back over it
  surface(s, high ? 10 : 5, 1, (u, v) => {
    const turn = (u - 0.5) * 2.5
    return new Vector3(4.15 + 0.85 * Math.cos(turn) - 0.32 * v, y + 0.03 + 0.5 * v, 0.95 * Math.sin(turn))
  }, screen)
  box(s, [8.05, 8.2], [1.02, 1.14], [-0.06, 0.06], P.bulb)
}
