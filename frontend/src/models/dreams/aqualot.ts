import { Matrix4, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { palm, rosette } from '../kit/plants/garden'
import { prism } from '../sculpt/prism'
import type { PlanPoint } from '../sculpt/prism'
import { seeded } from '../sculpt/random'
import { Sculptor } from '../sculpt/Sculptor'
import { basin, QUAY, WATER } from './yachtBasin'
import { LENGTH } from './yachtHull'
import { sculptYacht } from './yachtSculpture'

const HULL = 3.35

/** The corner of the plinth beyond the line x sx + z sz = reach. */
const corner = (sx: number, sz: number, reach: number): PlanPoint[] => [
  [sx * 1.42, sz * 1.42], [sx * 1.42, sz * (reach - 1.42)], [sx * (reach - 1.42), sz * 1.42],
]

/**
 * The 112 m hydrogen-electric concept, moored corner to corner between two quays, stern towards the front. This is the dream
 * as its picture shows it; round the board she lies out at sea (aqualotAtSea.ts) and her plot has a berth (aqualotBerth.ts).
 */
export const buildAqualot: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const bevel = high ? 0.012 : 0
  basin(solid, bevel)
  prism(solid, corner(-1, 1, 1.28), 0, QUAY, P.paleStone)
  prism(solid, corner(-1, 1, 1.38), QUAY, QUAY + 0.012, P.timberDeck)
  prism(solid, corner(1, -1, 1.1), 0, QUAY, P.paleStone)
  prism(solid, corner(1, -1, 1.2), QUAY, QUAY + 0.012, P.terraceStone)
  // a gangway from the front quay, and low lamps along both edges
  const along = new Matrix4().makeRotationY(-Math.PI / 4)
  box(solid, [-0.04, 0.04], [QUAY, QUAY + 0.02], [0.2, 0.94], P.teak, { matrix: along.clone().setPosition(0.16, 0, 0.16) })
  for (const t of [-0.7, -0.25, 0.25, 0.7]) {
    for (const [x, z] of [[-0.665 + t, 0.665 + t], [0.575 + t, -0.575 + t]]) {
      box(solid, [x - 0.012, x + 0.012], [QUAY, QUAY + 0.06], [z - 0.012, z + 0.012], P.bronze)
      box(solid, [x - 0.013, x + 0.013], [QUAY + 0.045, QUAY + 0.055], [z - 0.013, z + 0.013], P.bulb)
    }
  }
  // a shaded seat and planting on the front quay
  box(solid, [-1.3, -1.0], [QUAY, QUAY + 0.05], [1.2, 1.32], P.linen, { bevel })
  box(solid, [-1.32, -0.98], [QUAY + 0.26, QUAY + 0.275], [1.12, 1.36], P.plaster, { bevel: bevel / 2 })
  for (const x of [-1.31, -1.0]) box(solid, [x, x + 0.012], [QUAY, QUAY + 0.26], [1.33, 1.345], P.bronze)
  for (const [x, z] of [[-1.3, 0.9], [-0.55, 1.33]]) rosette(solid, new Vector3(x, QUAY, z), 0.11, high ? 14 : 8)
  palm(solid, new Vector3(1.1, QUAY, -1.12), 0.95, 'low', seeded(5))

  const yacht = new Sculptor()
  const clear = new Sculptor()
  sculptYacht(yacht, clear, detail)
  const k = HULL / LENGTH
  const place = new Matrix4().makeRotationY((Math.PI * 3) / 4)
    .multiply(new Matrix4().makeTranslation(-HULL / 2, WATER, 0))
    .multiply(new Matrix4().makeScale(k, k, k))
  solid.append(yacht, place)
  if (!clear.isEmpty) glass.append(clear, place)
}
