import { CylinderGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { broadleaf, sprayFoliage } from '../../kit/plants/sprays'
import { ARENA, fence } from './arena'
import * as F from './finishes'
import { chestnut, grazing, horse, standing } from '../../kit/horses/horse'
import { DEPTH, lantern, quoins, YARD } from './stables'

const TURF = 0.085

/** Turned earth, a foal at foot and the best grass, inside post and rail. */
function paddock(s: Sculptor, high: boolean): void {
  const [left, right, back, front] = [0.72, 1.4, -1.38, 0.12]
  const rail = (a: [number, number], b: [number, number]) => fence(s, a, b, TURF, 0.13, high ? 3 : 2, P.timberDeck, high ? 0.17 : 0.36)
  rail([left, back], [right, back])
  rail([right, back], [right, front])
  rail([right, front], [left, front])
  rail([left, front], [left, back])
  horse(s, at(1.12, TURF, -0.42, 0.108, { yaw: -0.9 }), grazing, chestnut, high)
  horse(s, at(0.98, TURF, -0.14, 0.066, { yaw: -1.5 }), standing, chestnut, high)
  box(s, [1.24, 1.36], [TURF, TURF + 0.045], [-0.12, 0.04], F.dressedStone, { bevel: 0.006 })
  box(s, [1.255, 1.345], [TURF + 0.03, TURF + 0.047], [-0.105, 0.025], P.poolWater)
}

function yardFurniture(s: Sculptor, high: boolean): void {
  const y = 0.09
  // mounting block, round bales of straw, buckets
  for (let i = 0; i < 3; i++) box(s, [-0.88, -0.78], [y, y + 0.075 - i * 0.025], [-0.12 + i * 0.03, -0.09 + i * 0.03], F.dressedStone)
  for (const [x, foot, z] of [[0.09, y, -0.86], [-0.03, y, -0.87], [0.03, y + 0.05, -0.865]]) box(s, [x - 0.055, x + 0.055], [foot, foot + 0.048], [z - 0.03, z + 0.03], F.straw, { bevel: 0.004 })
  for (const z of [-0.64, -0.36]) s.add(new CylinderGeometry(0.018, 0.014, 0.03, high ? 10 : 6), F.poleBlue, at(YARD.left + 0.04, y + 0.015, z))
}

/** The open side of the yard: low walls, ball-topped piers and a drive to the road. */
function gateway(s: Sculptor): void {
  const front = YARD.front - 0.02
  for (const side of [-1, 1]) {
    const middle = (YARD.left + YARD.right) / 2
    const pier = middle + side * 0.24
    const end = side < 0 ? YARD.left : YARD.right
    box(s, [Math.min(pier, end), Math.max(pier, end)], [0.07, 0.17], [front - 0.02, front + 0.02], F.honeyStone)
    box(s, [Math.min(pier, end), Math.max(pier, end)], [0.17, 0.182], [front - 0.028, front + 0.028], F.dressedStone)
    box(s, [pier - 0.035, pier + 0.035], [0.07, 0.27], [front - 0.035, front + 0.035], F.honeyStone)
    box(s, [pier - 0.045, pier + 0.045], [0.27, 0.285], [front - 0.045, front + 0.045], F.dressedStone, { bevel: 0.004 })
    lantern(s, pier, 0.305, front)
  }
}

export function grounds(s: Sculptor, high: boolean, random: Random): void {
  box(s, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(s, [-1.43, 1.43], [0.06, TURF - 0.003], [-1.43, 1.43], F.grass)
  // gravel sweeps from the yard past the lorry and round to the arena gate
  prism(s, [[-0.68, -0.05], [-0.12, -0.05], [-0.08, 0.2], [-0.46, 0.3], [-0.46, 1.1], [-0.62, 1.43], [-1.34, 1.43], [-1.36, 0.42], [-1.22, 0.16], [-0.86, 0.08]], 0.06, TURF, F.gravel)
  gateway(s)
  yardFurniture(s, high)
  paddock(s, high)
  // clipped hedges beside the arena, oaks at the edges
  const leaves = high ? 180 : 40
  for (const x of [-1.1, -0.98, 0.38]) sprayFoliage(s, new Vector3(x, 0.12, 0.05), new Vector3(0.06, 0.055, 0.05), leaves / 2, 0, F.hedge, random)
  broadleaf(s, new Vector3(1.16, TURF, -1.12), 0.88, 0.3, high, F.oakLeaf, random)
  broadleaf(s, new Vector3(YARD.left - DEPTH + 0.12, TURF, 0.26), 0.42, 0.15, high, F.oakLeaf, random)
  for (const [x, z] of [[ARENA.x[0] - 0.02, 0.24], [ARENA.x[1], 0.2]]) {
    box(s, [x - 0.007, x + 0.007], [0.07, 0.36], [z - 0.007, z + 0.007], P.bronze)
    lantern(s, x, 0.375, z)
  }
  if (high) quoins(s, YARD.right + DEPTH, YARD.back - DEPTH, [0.09, 0.37])
}
