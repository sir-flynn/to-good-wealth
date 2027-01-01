import { Matrix4, Vector3 } from 'three'
import { palm, rosette } from '../kit/plants/garden'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { prism } from '../sculpt/prism'
import type { PlanPoint } from '../sculpt/prism'
import { seeded } from '../sculpt/random'
import { Sculptor } from '../sculpt/Sculptor'
import { atSea } from './aqualotAtSea'
import { basin, QUAY, WATER } from './yachtBasin'
import { HULL as AT_SEA } from './yachtHull'

const HULL = 3.5

/** The corner of the plinth beyond the line x sx + z sz = reach. */
const corner = (sx: number, sz: number, reach: number): PlanPoint[] => [
  [sx * 1.42, sz * 1.42], [sx * 1.42, sz * (reach - 1.42)], [sx * (reach - 1.42), sz * 1.42],
]

/**
 * Our own hydrogen yacht of 112 metres, moored corner to corner between two quays, stern towards the front. This is the dream
 * as its picture shows it; round the board she lies out at sea (aqualotAtSea.ts) and her plot has a berth (aqualotBerth.ts).
 * All that stands on the quays is small, as she is as long as a street.
 */
export const buildAqualot: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const bevel = high ? 0.012 : 0
  basin(solid, bevel)
  for (const [sx, sz, reach] of [[-1, 1, 1.72], [1, -1, 1.5]] as const) {
    prism(solid, corner(sx, sz, reach), 0, QUAY, P.paleStone)
    prism(solid, corner(sx, sz, reach + 0.06), QUAY, QUAY + 0.01, sx < 0 ? P.timberDeck : P.terraceStone)
  }
  // low lamps along both edges, and young palms behind them
  for (const t of [-0.45, -0.15, 0.15, 0.45]) {
    for (const [x, z] of [[-0.9 + t, 0.9 + t], [0.79 + t, -0.79 + t]]) {
      box(solid, [x - 0.006, x + 0.006], [QUAY, QUAY + 0.045], [z - 0.006, z + 0.006], P.bronze)
      box(solid, [x - 0.01, x + 0.01], [QUAY + 0.045, QUAY + 0.06], [z - 0.01, z + 0.01], P.bulb)
    }
  }
  for (const [i, [x, z]] of [[-1.3, 0.72], [-1.2, 1.24], [-0.72, 1.32], [1.3, -0.62], [1.16, -1.2], [0.62, -1.3]].entries()) {
    palm(solid, new Vector3(x, QUAY, z), 0.3 + (i % 3) * 0.05, 'low', seeded(5 + i))
    rosette(solid, new Vector3(x + 0.07, QUAY, z - 0.05), 0.04, high ? 8 : 6)
  }
  // a pavilion where guests wait, and the gangway to her side
  box(solid, [-1.14, -0.94], [QUAY, QUAY + 0.02], [0.98, 1.12], P.linen, { bevel: bevel / 2 })
  box(solid, [-1.2, -0.88], [QUAY + 0.12, QUAY + 0.132], [0.92, 1.18], P.plaster, { bevel: bevel / 3 })
  for (const [x, z] of [[-1.18, 0.94], [-0.9, 0.94], [-1.18, 1.16], [-0.9, 1.16]]) box(solid, [x - 0.005, x + 0.005], [QUAY, QUAY + 0.12], [z - 0.005, z + 0.005], P.bronze)

  const [yacht, clear] = [new Sculptor(), new Sculptor()]
  atSea(yacht, clear, detail)
  const k = HULL / AT_SEA
  // her tender lies on the side that is looked at
  const place = new Matrix4().makeRotationY((Math.PI * 3) / 4).setPosition(0, WATER, 0).multiply(new Matrix4().makeScale(k, k, k))
  solid.append(yacht, place)
  if (!clear.isEmpty) glass.append(clear, place)
}
