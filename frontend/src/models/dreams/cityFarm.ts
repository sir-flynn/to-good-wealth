import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { barn, milkChurn, strawBale } from './cityFarm/barn'
import { polytunnel, raisedBed, wheelbarrow } from './cityFarm/garden'
import { terraceRow } from './cityFarm/terrace'
import { breakfastTable, fence, gateway, henHouse, paddock } from './cityFarm/yard'
import { festoon, lantern } from '../kit/dressing/lights'
import { clayCloth, earth, grass, ochreCloth, plumCloth, sageCloth, slateBlue, straw } from '../kit/finishes'
import { person } from '../kit/people/person'
import { placed, stand } from '../kit/placing/placed'
import { tree } from '../kit/plants/loose'

const GROUND = 0.09

/** The city farm, East London: a red barn, a paddock of goats and beds full of tomatoes, with the terraces looking on. */
export const buildCityFarm: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const random = seeded(61)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.43, 1.43], [0.06, GROUND - 0.004], [-1.43, 1.43], earth)
  box(solid, [-1.43, 1.43], [0.06, GROUND + 0.008], [-1.43, -0.72], P.terraceStone)
  box(solid, [-1.43, 1.43], [0.06, GROUND], [-0.68, -0.62], grass)
  box(solid, [-0.42, 0.5], [0.06, GROUND], [-0.4, 0.62], grass)
  box(solid, [0.52, 0.64], [0.07, GROUND], [-0.6, 0.78], P.paleStone)
  box(solid, [0.38, 0.64], [0.07, GROUND], [0.8, 1.43], P.paleStone)
  box(solid, [-1.43, 1.43], [0.07, GROUND + 0.001], [0.72, 0.84], P.paleStone)
  box(solid, [-1.42, -0.5], [0.06, GROUND], [0.86, 1.42], grass)

  placed(solid, stand([0, GROUND + 0.008, -0.94]), (p) => terraceRow(p, detail))
  for (const x of [-1.1, -0.36, 0.36, 1.1]) lantern(solid, [x, GROUND + 0.008, -0.76], 0.3)
  fence(solid, [[-1.4, -0.65], [1.4, -0.65]], GROUND, detail)

  placed(solid, stand([-0.95, GROUND, -0.12], { yaw: 0.12 }), (p) => barn(p, detail))
  strawBale(solid, detail, [-0.56, GROUND, 0.42], 0.6)
  strawBale(solid, detail, [-0.6, GROUND + 0.05, 0.43], 0.4)
  if (high) milkChurn(solid, [-1.24, GROUND, 0.38])

  fence(solid, [[-0.42, 0.62], [-0.42, -0.4], [0.5, -0.4], [0.5, 0.62], [-0.42, 0.62]], GROUND, detail)
  placed(solid, stand([0.04, GROUND, 0.13]), (p) => paddock(p, detail))

  polytunnel(solid, glass, detail, [1.04, GROUND, -0.2], 0.29, 0.74)
  raisedBed(solid, detail, random, [0.82, GROUND, 0.44], 0.25, 0.5, 'kale')
  raisedBed(solid, detail, random, [1.2, GROUND, 0.44], 0.25, 0.5, 'beans')
  raisedBed(solid, detail, random, [0.82, GROUND, 1.13], 0.25, 0.5, 'tomatoes')
  raisedBed(solid, detail, random, [1.2, GROUND, 1.13], 0.25, 0.5, 'beetroot')

  placed(solid, stand([-1.02, GROUND, 1.18], { yaw: 0.08 }), (p) => breakfastTable(p, detail))
  placed(solid, stand([-0.2, GROUND, 1.02], { yaw: 0.35 }), (p) => henHouse(p, detail))
  placed(solid, stand([0.51, GROUND, 1.36]), gateway)
  placed(solid, stand([0.22, GROUND, 0.98], { yaw: 2.4 }), wheelbarrow)

  const farmhands: [number, number, number, number, typeof straw, number, boolean][] = [
    [-0.12, 0.7, 0.13, Math.PI, ochreCloth, 4, true], [0.02, 0.69, 0.12, 3.3, slateBlue, 1, true], [0.17, 0.71, 0.135, 2.9, clayCloth, 2, true],
    [-0.8, 0.5, 0.18, 0.7, sageCloth, 1, true], [1.01, 1.0, 0.13, 1.4, plumCloth, 0, true], [1.01, 1.24, 0.125, -1.4, ochreCloth, 3, true], [1.01, 0.5, 0.175, -1.5, P.linen, 2, true],
    [0.5, 1.1, 0.13, 0.2, clayCloth, 4, false], [-0.5, -0.78, 0.17, 1.4, P.upholstery, 3, false],
  ]
  farmhands.slice(0, high ? 9 : 3).forEach(([x, z, height, yaw, top, kind, reaching]) =>
    person(solid, detail, { at: [x, GROUND, z], height, yaw, top, legs: height > 0.15 ? plumCloth : slateBlue, kind, reaching }))

  tree(solid, [-1.25, GROUND, 0.72], 0.52, detail, random)
  tree(solid, [-0.34, GROUND, -0.52], 0.46, detail, random)
  const lamps = high ? 10 : 5
  for (const x of [-1.4, -0.6]) box(solid, [x - 0.008, x + 0.008], [GROUND, 0.46], [0.99, 1.006], P.timberDark)
  festoon(solid, [-1.4, 0.45, 1.0], [-0.6, 0.45, 1.0], 0.07, lamps, detail)
}
