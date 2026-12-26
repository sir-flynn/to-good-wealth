import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { boulder } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { terrain } from '../../kit/ground/terrain'
import { conifer } from '../../kit/plants/sprays'
import { noise } from '../../sculpt/noise'
import * as F from './finishes'

export const WATER = 0.115
export const CABIN = { x: -0.6, z: -0.66, floor: 0.27 }

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

const waterline = (x: number) => 0.02 + 0.09 * Math.sin(x * 2.4 + 0.6) - 0.24 * smooth(0.1, 1.2, x)

/** Land behind a curving beach, levelled where the cabin stands and running under the lake in front. */
export function ground(x: number, z: number): number {
  const inland = waterline(x) - z
  let y = 0.065 + 0.12 * smooth(-0.1, 0.22, inland) + 0.16 * smooth(0.15, 1.3, inland)
  y += (noise(x * 3 + 7, 1, z * 3 + 7) - 0.5) * 0.09 * smooth(0.1, 0.4, inland)
  const level = smooth(0.62, 0.42, Math.hypot(x - CABIN.x, z - CABIN.z))
  return y + (CABIN.floor - 0.05 - y) * level
}

const PINES: readonly (readonly [x: number, z: number, height: number])[] = [
  [-1.22, -1.2, 1.2], [-0.88, -1.19, 1.42], [-0.3, -1.2, 1.3], [0.04, -1.14, 1.5], [0.36, -1.24, 1.12], [0.62, -1.04, 1.32],
  [0.96, -1.18, 1.46], [1.24, -0.96, 1.1], [0.3, -0.74, 0.82], [0.92, -0.7, 0.9], [-1.28, -0.44, 0.92], [1.31, -1.29, 0.86], [-1.34, -0.12, 0.6],
]

export function shore(s: Sculptor, high: boolean, random: Random): void {
  box(s, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  // set just inside the banks, so the two never share a face
  box(s, [-1.427, 1.427], [0.05, WATER], [-0.6, 1.43], F.lake)
  terrain(s, ground, {
    half: 1.43, cells: high ? 44 : 22, foot: 0.05, side: P.sandstone,
    finish: (x, z, y) => (y < 0.165 ? F.pebbles : noise(x * 4, 5, z * 4) > 0.55 ? F.meadow : F.forestFloor),
  })
  for (const [x, z, height] of PINES) {
    conifer(s, new Vector3(x, ground(x, z) - 0.02, z), height, height * 0.165, { high, finish: F.pineNeedle }, random)
  }
  const stones: [number, number, number][] = [[0.42, -0.1, 0.07], [0.54, -0.16, 0.045], [-1.02, 0.02, 0.06], [-0.9, 0.09, 0.035], [1.1, -0.28, 0.08], [1.24, -0.2, 0.05], [1.3, -0.36, 0.06]]
  for (const [x, z, size] of stones) boulder(s, new Vector3(x, WATER, z), new Vector3(size * 1.3, size * 0.8, size), high ? 2 : 1, P.granite, random)
}
