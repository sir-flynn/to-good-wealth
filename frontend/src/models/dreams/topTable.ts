import { Vector3 } from 'three'
import { finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { festoon } from '../kit/dressing/bunting'
import { placer } from '../kit/placing/placer'
import { broadTree } from '../kit/plants/shingled'
import { turned } from '../kit/turned/smooth'
import { diningTable, TABLE_Z } from './topTable/diningTable'
import { fountain, hedges, lawnGreen } from './topTable/garden'
import { residence } from './topTable/residence'
import { southPortico } from './topTable/southPortico'

const magnolia = finish('#56654f', 0.7)
const mownLight = finish('#818c70', 0.95)

const POLE = [[0.022, 0], [0.022, 0.012], [0.007, 0.02], [0.006, 0.44], [0.011, 0.45], [0.001, 0.46]] as const

/** The south front of the White House, its bowed portico looking down the lawn at one very long table. */
export const buildTopTable: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const put = placer(solid, high ? 0.006 : 0)
  put([-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  // mown in stripes that run down towards the Ellipse
  const stripes = 12
  for (let i = 0; i < stripes; i++) {
    const x = -1.42 + (i * 2.84) / stripes
    put([x, x + 2.84 / stripes], [0.05, 0.1], [-1.42, 1.42], i % 2 ? lawnGreen : mownLight, { bevel: 0 })
  }

  residence(solid, high)
  southPortico(solid, high)
  hedges(solid, high)
  fountain(solid, new Vector3(0, 0.1, 1.17), high)
  diningTable(solid, high)

  const poles = [-1.3, -0.44, 0.44, 1.3]
  for (const z of [TABLE_Z - 0.24, TABLE_Z + 0.24]) {
    for (const x of poles) {
      turned(solid, high ? POLE : POLE.slice(2, 4), new Vector3(x, 0.1, z), high ? 7 : 4, P.bronze)
    }
    poles.slice(1).forEach((x, i) => festoon(solid, new Vector3(poles[i], 0.545, z), new Vector3(x, 0.545, z), 0.055, high ? 9 : 4))
  }

  const random = seeded(11)
  for (const [x, z, height, spread] of [[-0.98, -0.4, 0.68, 0.27], [0.98, -0.4, 0.72, 0.27], [-1.24, -0.12, 0.4, 0.16], [1.26, -0.12, 0.42, 0.15]]) {
    broadTree(solid, new Vector3(x, 0.1, z), height, spread, high, magnolia, random)
  }
}
