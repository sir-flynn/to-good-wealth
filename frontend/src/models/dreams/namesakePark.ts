import { Matrix4, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { Finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { rosette } from '../kit/plants/garden'
import { prism } from '../sculpt/prism'
import type { PlanPoint } from '../sculpt/prism'
import { seeded } from '../sculpt/random'
import { ribbon, smooth } from '../sculpt/ribbon'
import { bandstand } from './namesakePark/bandstand'
import { blossom, brick, copperBeech, gravel, lawn, lime } from './namesakePark/finishes'
import { bench, lampPost, swings } from './namesakePark/furniture'
import { boundary, parkGate } from './namesakePark/gate'
import { parkTree } from './namesakePark/trees'
import { columnRow, warehouseWall } from './namesakePark/warehouse'

const GROUND = 0.1
const GATE = 1.33
const CENTRE: PlanPoint = [0.12, -0.2]

const TREES: [x: number, z: number, height: number, foliage: Finish][] = [
  [-1.12, -0.62, 0.92, lime], [0.62, -1.02, 0.9, P.oliveLeaf], [1.02, -0.74, 0.98, copperBeech], [1.16, 0.1, 0.72, lime],
  [1.1, 0.88, 0.6, blossom], [-1.18, 1.0, 0.56, blossom], [-1.2, 0.18, 0.66, P.oliveLeaf], [-0.12, -1.02, 0.7, lime],
]

const disc = ([x, z]: PlanPoint, radius: number, points: number) =>
  Array.from({ length: points }, (_, i): PlanPoint => {
    const angle = (i / points) * Math.PI * 2
    return [x + Math.sin(angle) * radius, z + Math.cos(angle) * radius]
  })

const turned = (x: number, z: number, angle: number) => new Matrix4().makeRotationY(angle).setPosition(x, GROUND + 0.006, z)

/** A city park where a warehouse stood: gate, bandstand, swings and trees, with one old wall kept behind them. */
export const buildNamesakePark: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(55)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.42, 1.42], [0.06, GROUND], [-1.42, 1.42], lawn)

  const steps = high ? 14 : 7
  const paths: PlanPoint[][] = [
    [[0, 1.42], [0, 1.0], [0.04, 0.55], [0.1, 0.1]],
    [[0.02, 0.86], [-0.35, 0.92], [-0.75, 0.84], [-1.0, 0.62]],
    [[0.3, 0.2], [0.75, 0.42], [1.1, 0.5], [1.41, 0.46]],
  ]
  // paths lie at slightly different heights, so they never flicker where they cross
  paths.forEach((path, i) => prism(solid, ribbon(smooth(path, steps), i ? -0.07 : -0.13, i ? 0.07 : 0.13), GROUND - 0.01, GROUND + 0.006 - i * 0.0012, gravel))
  prism(solid, disc(CENTRE, 0.66, high ? 40 : 20), GROUND - 0.01, GROUND + 0.0075, gravel)
  prism(solid, disc([-0.78, 0.42], 0.4, high ? 24 : 12), GROUND - 0.01, GROUND + 0.009, P.desertSand)

  warehouseWall(solid, -1.38, GROUND, high, random)
  // the warehouse floor plan survives as a line of brick in the grass
  box(solid, [-1.33, -1.27], [GROUND - 0.01, GROUND + 0.05], [-1.3, -0.95], brick)
  box(solid, [1.24, 1.3], [GROUND - 0.01, GROUND + 0.035], [-1.3, 0.3], brick)
  columnRow(solid, [-0.86, -0.56], -0.86, GROUND, 0.5)

  bandstand(solid, new Matrix4().setPosition(CENTRE[0], GROUND + 0.008, CENTRE[1]), high)
  parkGate(solid, GATE, GROUND, high)
  boundary(solid, GATE, GROUND, high)
  swings(solid, turned(-0.78, 0.42, 0.35), high)

  bench(solid, turned(0.72, 0.1, -0.95 - Math.PI / 2))
  bench(solid, turned(0.3, 0.86, -Math.PI / 2))
  bench(solid, turned(-0.52, -0.42, 1.2))
  for (const [x, z] of [[-0.2, 0.62], [0.24, 0.62], [0.82, 0.6], [-0.44, 0.08], [0.78, -0.42], [-0.62, 1.04]]) lampPost(solid, x, GROUND, z, high)

  for (const [x, z, height, foliage] of TREES) parkTree(solid, new Vector3(x, GROUND - 0.01, z), height, foliage, high, random)
  for (const side of [-1, 1]) {
    prism(solid, disc([side * 0.52, 1.14], 0.12, high ? 18 : 10), GROUND, GROUND + 0.02, P.sandstone)
    for (let i = 0; i < (high ? 9 : 5); i++) {
      const [angle, r] = [i * 2.4, 0.085 * Math.sqrt(i / 9)]
      const at = new Vector3(side * 0.52 + Math.sin(angle) * r, GROUND + 0.018, 1.14 + Math.cos(angle) * r)
      rosette(solid, at, 0.05, high ? 9 : 6, i % 3 ? blossom : P.agaveLeaf, 0.3)
    }
  }
}
