import { Color, Vector3 } from 'three'
import type { Detail } from '../materials/solid'
import { box } from '../sculpt/box'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { flame, pool, poolEdge } from './finishes'
import { boxes, TERRACE } from './kit'

const LEFT = -6.2
const RIGHT = 0.9
const REAR = -1.75
const WATER = 0.3
const LIT = new Color('#cfe0f2')

/** Where lamps are let into the wall at the back, and how far each is seen through the water. */
const LAMPS = [-5.0, -3.9, -2.8, -1.7]
const REACH = { across: 0.42, out: 0.8 }

/** The surface, which knows of the lamps below it, and of the two steps at the shallow end that show through. */
function water(solid: Sculptor, high: boolean): void {
  const cell = high ? 0.1 : 0.24
  const [columns, rows] = [Math.ceil((RIGHT - LEFT) / cell), Math.ceil((-0.03 - REAR) / cell)]
  const up = new Vector3(0, 1, 0)
  const tone = pool.colour.clone()
  const grid = Array.from({ length: columns + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => {
    const [x, z] = [LEFT + ((RIGHT - LEFT) * i) / columns, REAR + ((-0.03 - REAR) * j) / rows]
    const lit = LAMPS.reduce((sum, at) => sum + Math.exp(-(((x - at) / REACH.across) ** 2) * 2.2 - ((z - REAR) / REACH.out) * 2.4), 0)
    return solid.vertex(new Vector3(x, WATER, z), up, { ...pool, colour: tone.clone().lerp(LIT, Math.min(0.42, lit * 0.36)) }, pool.glow + lit * 0.42)
  }))
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) solid.quad(grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j])
  for (const [x0, x1, by] of [[-0.86, -0.6, 0.05], [-0.6, -0.36, 0.12]]) {
    box(solid, [x0, x1], [WATER, WATER + 0.0008], [REAR, -0.08], { ...pool, colour: tone.clone().lerp(LIT, by), glow: pool.glow + by * 0.4 })
  }
}

/** An infinity pool: still water level with a dark lip, slipping over the front towards the lake. */
export function housePool(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.01 : 0)

  put([LEFT, RIGHT], [-0.4, 0.1], [REAR, -0.05], P.poolLining, { bevel: 0 })
  water(solid, high)
  // the falling sheet, its catch basin, and a line of light behind the fall
  put([LEFT, RIGHT], [0.02, WATER - 0.0004], [-0.031, -0.02], poolEdge, { bevel: 0 })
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
