import { Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sashWindow } from '../../kit/buildings/sashWindow'
import { facing, placer } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'
import { turned } from '../../kit/turned/smooth'

const limewash = finish('#dccfd6', 0.85)
const pantile = finish('#a5685c', 0.8)
const brick = finish('#94605e', 0.9)
const door = finish('#5a5486', 0.6)

const FRONT = -0.42
const BACK = -1.3
const X = -1.16
const HALF = 0.21
const EAVES = 0.52
const RIDGE = 0.72

/** One of the lime-washed, pantiled cottages that crowd the market place. */
export function cottage(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.005 : 0)
  put([X - HALF, X + HALF], [0.08, EAVES], [BACK, FRONT], limewash)
  const face = facing(X, 0, 0)
  upright(s, [[-HALF, EAVES], [HALF, EAVES], [0, RIDGE]], BACK, FRONT, limewash, face)
  for (const side of [-1, 1]) {
    upright(s, [[side * (HALF + 0.035), EAVES - 0.03], [0, RIDGE], [0, RIDGE + 0.022], [side * (HALF + 0.035), EAVES - 0.008]], BACK - 0.02, FRONT + 0.025, pantile, face)
    // the raised rolls between columns of tiles
    const rolls = high ? 22 : 9
    for (let i = 0; i <= rolls; i++) {
      const z = BACK - 0.01 + (i * (FRONT - BACK + 0.02)) / rolls
      upright(s, [[side * (HALF + 0.037), EAVES - 0.008], [0, RIDGE + 0.022], [0, RIDGE + 0.032], [side * (HALF + 0.037), EAVES + 0.002]], z, z + 0.012, pantile, face)
    }
  }
  put([X - 0.06, X + 0.06], [RIDGE - 0.08, RIDGE + 0.12], [BACK + 0.06, BACK + 0.2], brick)
  put([X - 0.07, X + 0.07], [RIDGE + 0.12, RIDGE + 0.14], [BACK + 0.05, BACK + 0.21], P.sandstone)
  for (const x of [-0.03, 0.03]) turned(s, [[0.018, RIDGE + 0.14], [0.014, RIDGE + 0.2], [0.019, RIDGE + 0.21]], new Vector3(X + x, 0, BACK + 0.13), 7, pantile)

  const street = facing(X, FRONT, 0)
  const front = placer(s, 0, street)
  sashWindow(s, street, { x: -0.09, y: 0.36, width: 0.08, height: 0.11, frame: P.linen })
  sashWindow(s, street, { x: 0.09, y: 0.36, width: 0.08, height: 0.11, frame: P.linen })
  sashWindow(s, street, { x: 0.08, y: 0.17, width: 0.12, height: 0.11, frame: P.linen, bars: [2, 1] })
  front([-0.13, -0.06], [0.1, 0.28], [0, 0.012], door)
  front([-0.14, -0.05], [0.28, 0.292], [0, 0.022], P.sandstone)
  front([-0.14, -0.05], [0.09, 0.106], [0, 0.04], P.paleStone)
  const side = facing(X + HALF, (FRONT + BACK) / 2, Math.PI / 2)
  for (const x of [-0.24, 0.02, 0.28]) sashWindow(s, side, { x, y: 0.34, width: 0.08, height: 0.11, frame: P.linen })
  const outer = facing(X - HALF, (FRONT + BACK) / 2, -Math.PI / 2)
  for (const x of [-0.26, 0.26]) for (const y of [0.17, 0.36]) sashWindow(s, outer, { x, y, width: 0.09, height: 0.11, frame: P.linen })
  sashWindow(s, facing(X, BACK, Math.PI), { x: 0, y: 0.36, width: 0.09, height: 0.11, frame: P.linen })
}
