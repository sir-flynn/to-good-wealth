import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import type { PlanPoint } from '../sculpt/prism'
import { seeded } from '../sculpt/random'
import { lantern } from '../kit/dressing/lights'
import { grass, paper, steel } from '../kit/finishes'
import { person } from '../kit/people/person'
import { placed, stand } from '../kit/placing/placed'
import { tree } from '../kit/plants/loose'
import { drum } from '../kit/shapes/solids'
import { atrium } from './fundTheCure/atrium'
import { bicycleRack, outdoorTable, rememberingGarden } from './fundTheCure/grounds'
import { doubleHelix } from './fundTheCure/helix'
import { labBlock, plantTower } from './fundTheCure/labs'
import { roofRestaurant } from './fundTheCure/roofRestaurant'

const PAVING = 0.09
const LINES = [-1.36, -0.76, -0.14, 0.46]
// where the inner and outer faces of the right-hand wing stand along those lines: two arms pinched together like a chromosome
const INNER = [0.34, 0.24, 0.22, 0.32]
const DEPTH = 0.62

/** The research centre, Cambridge: two arms of laboratories pinched like a chromosome round a glass street, and the reason for it all out front. */
export const buildFundTheCure: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const random = seeded(37)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.43, 1.43], [0.06, PAVING - 0.008], [-1.43, 1.43], grass)
  box(solid, [-1.04, 1.04], [0.07, PAVING - 0.004], [-1.4, 0.7], P.terraceStone)
  box(solid, [-0.5, 0.5], [0.07, PAVING], [0.4, 1.43], P.paleStone)
  box(solid, [-1.43, 1.43], [0.07, PAVING - 0.002], [0.62, 0.76], P.paleStone)

  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const at = (x: number, z: number): PlanPoint => [side * x, z]
      labBlock(solid, glass, detail, {
        outer: [at(INNER[i] + DEPTH, LINES[i]), at(INNER[i + 1] + DEPTH, LINES[i + 1])],
        inner: [at(INNER[i], LINES[i]), at(INNER[i + 1], LINES[i + 1])],
        showsFront: i === 2, showsBack: i === 0,
      }, i + (side > 0 ? 3 : 0))
    }
    plantTower(solid, detail, [side * 1.03, -0.76], side, 0)
    plantTower(solid, detail, [side * 1.01, -0.14], side, 0)
  }
  const street = INNER.map((x, i): PlanPoint => [x, LINES[i]])
  atrium(solid, glass, detail, [...street, ...street.map(([x, z]): PlanPoint => [-x, z]).reverse()], [[-INNER[3], LINES[3]], [INNER[3], LINES[3]]], LINES[0])

  roofRestaurant(solid, detail)

  drum(solid, [0, PAVING - 0.005, 0.98], 0.4, 0.4, 0.03, high ? 40 : 18, P.paleStone)
  drum(solid, [0, PAVING, 0.98], 0.36, 0.36, 0.029, high ? 40 : 18, P.poolWater)
  placed(solid, stand([0, PAVING + 0.075, 0.98], { yaw: 0.4 }), (p) => doubleHelix(p, detail))

  placed(solid, stand([-1.0, PAVING - 0.008, 1.06]), (p) => rememberingGarden(p, detail))
  placed(solid, stand([0.98, PAVING - 0.002, 1.0]), (p) => outdoorTable(p, detail))
  bicycleRack(solid, detail, [1.24, PAVING - 0.006, 0.22])
  tree(solid, [1.22, PAVING - 0.01, 1.24], 0.46, detail, random)
  tree(solid, [1.2, PAVING - 0.01, -1.2], 0.48, detail, random)
  const arrivals: [number, number, number][] = [[-0.32, 0.6, 2.9], [0.36, 0.62, 2.7], [0.46, 0.9, -1.3]]
  arrivals.slice(0, high ? 3 : 1).forEach(([x, z, yaw], i) => person(solid, detail, { at: [x, PAVING, z], height: 0.15, yaw, top: [paper, P.upholstery, steel][i], kind: i + 1 }))
  for (const x of [-0.46, 0.46]) for (const z of [0.72, 1.36]) lantern(solid, [x, PAVING, z], 0.14)
}
