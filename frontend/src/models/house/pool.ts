import type { Detail } from '../materials/solid'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { flame, pool, poolEdge } from './finishes'
import { boxes, TERRACE } from './kit'

const LEFT = -6.2
const RIGHT = 0.9
const REAR = -1.75
const WATER = 0.3

/** An infinity pool: still water level with a dark lip, slipping over the front towards the lake. */
export function housePool(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.01 : 0)

  put([LEFT, RIGHT], [-0.4, 0.1], [REAR, -0.05], P.poolLining, { bevel: 0 })
  put([LEFT, RIGHT], [0.1, WATER], [REAR, -0.03], pool, { bevel: 0 })
  // the falling sheet, its catch basin, and a line of light behind the fall
  put([LEFT, RIGHT], [0.02, WATER - 0.004], [-0.031, -0.02], poolEdge, { bevel: 0 })
  put([LEFT, RIGHT], [-0.4, 0.05], [-0.021, 0], P.bladeStone, { bevel: 0 })
  put([LEFT + 0.05, RIGHT - 0.05], [0.05, high ? 0.062 : 0.085], [-0.019, -0.006], P.lampStrip, { bevel: 0 })

  // coping along the terrace
  put([LEFT, RIGHT + 0.14], [TERRACE, TERRACE + 0.012], [REAR - 0.14, REAR], P.paleStone)
  put([RIGHT, RIGHT + 0.14], [TERRACE, TERRACE + 0.012], [REAR, 0], P.paleStone)

  // a raised spa spilling into the shallow end
  put([-6.12, -5.62], [0.1, 0.44], [-1.7, -1.02], P.darkStone)
  put([-6.06, -5.68], [0.44, 0.447], [-1.64, -1.08], pool, { bevel: 0 })

  // stepping stones to the terrace
  for (let i = 0; i < 3; i++) put([-0.24 + i * 0.37, 0.07 + i * 0.37], [0.2, 0.345], [-1.72, -0.12], P.paleStone)

  // fire bowls on the deep corners
  for (const [x, z] of [[1.14, -0.17], [-6.4, -0.2]]) {
    put([x - 0.1, x + 0.1], [TERRACE, TERRACE + 0.16], [z - 0.1, z + 0.1], P.darkStone)
    put([x - 0.065, x + 0.065], [TERRACE + 0.16, TERRACE + 0.175], [z - 0.065, z + 0.065], flame, { bevel: 0 })
  }
}
