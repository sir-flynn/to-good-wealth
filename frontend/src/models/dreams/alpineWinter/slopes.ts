import { Vector3 } from 'three'
import type { Sculptor } from '../../sculpt/Sculptor'
import { terrain } from '../../kit/ground/terrain'
import { facet } from '../../kit/shapes/facet'
import { noise } from '../../sculpt/noise'
import * as F from './finishes'

export const KNOLL = { x: -0.74, z: 0.56, top: 0.33 }
export const PAD = { x: 0.92, z: 0.98, top: 0.13 }

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Height of the snow: a valley at the front, a long open slope behind, a shelf for the castle and a flat for the helicopter. */
export function ground(x: number, z: number): number {
  // the slope falls away again towards the edges, so the plinth never ends in a high wall
  const edge = smooth(1.46, 0.95, Math.max(Math.abs(x), -z))
  const rise = 0.14 + 0.5 * smooth(0.75, -0.9, z) * (0.36 + 0.64 * edge)
  const drifts = (noise(x * 2.6 + 9, 0, z * 2.6 + 4) - 0.5) * 0.12 + (noise(x * 7, 3, z * 7) - 0.5) * 0.025
  let y = rise + drifts * smooth(1.42, 1.0, Math.max(Math.abs(x), z) - 0.02)
  const knoll = smooth(0.74, 0.52, Math.hypot((x - KNOLL.x) * 1.02, (z - KNOLL.z) * 1.15))
  y += (KNOLL.top - y) * knoll
  // drifts banked against the foot of the long ridge
  y += 0.1 * smooth(0.55, 0.05, Math.hypot(x - 0.08, z + 0.2))
  const flat = smooth(0.52, 0.34, Math.hypot(x - PAD.x, z - PAD.z))
  return y + (PAD.top - y) * flat
}

/** One run down the mountain, as a path in plan. */
export type Run = (t: number) => readonly [x: number, z: number]

export const RUNS: readonly Run[] = [
  (t) => [0.3 + 0.13 * Math.sin(t * 13) * (0.5 + t * 0.6), -0.05 + t * 1.3],
  (t) => [0.62 - 0.16 * t + 0.1 * Math.sin(t * 15 + 2), -0.2 + t * 1.0],
  (t) => [-0.04 + 0.18 * t + 0.09 * Math.sin(t * 12 + 4), 0.0 + t * 1.32],
]

/** Paired ski tracks pressed into the snow. */
function tracks(s: Sculptor, run: Run, until: number, high: boolean): void {
  const steps = high ? 48 : 20
  // clear of the ground, which is a coarser mesh at low detail
  const lift = high ? 0.008 : 0.016
  const point = (t: number, offset: number) => {
    const [x, z] = run(t)
    const [nx, nz] = run(t + 0.004)
    const length = Math.hypot(nx - x, nz - z)
    const px = x + ((nz - z) / length) * offset
    const pz = z - ((nx - x) / length) * offset
    return new Vector3(px, ground(px, pz) + lift, pz)
  }
  for (const side of [-0.013, 0.013]) {
    for (let i = 0; i < steps; i++) {
      const [a, b] = [(i / steps) * until, ((i + 1) / steps) * until]
      facet(s, [point(a, side - 0.005), point(b, side - 0.005), point(b, side + 0.005), point(a, side + 0.005)], F.trackLine)
    }
  }
}

export const REACHED = [0.62, 0.55, 0.9] as const

export function slopes(s: Sculptor, high: boolean): void {
  terrain(s, ground, { half: 1.43, cells: high ? 44 : 20, foot: 0.06, side: F.snowCut, finish: () => F.snow })
  RUNS.forEach((run, i) => tracks(s, run, REACHED[i], high))
}
