import { Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sashWindow, windowPane } from '../../kit/buildings/sashWindow'
import { facing, placer } from '../../kit/placing/placer'
import type { Put } from '../../kit/placing/placer'
import { arch, oval, upright } from '../../kit/shapes/upright'
import { column, turned } from '../../kit/turned/smooth'

const ashlar = finish('#b59a93', 0.85, { pattern: P.sandstone.pattern })
const quoin = finish('#a2867f', 0.88, { pattern: P.sandstone.pattern })
const slate = finish('#4b415c', 0.7)
const FLOOR = 0.2
const LINTEL = 0.56
const EAVES = 1.02
const APEX = 1.26
const HALF = 0.5
const BACK = -1.24

/** The first floor's three-part window: a tall round-headed light between two square ones. */
function venetianWindow(s: Sculptor, put: Put, x: number, z: number, high: boolean): void {
  const at = facing(x, z, 0)
  const y = 0.7
  upright(s, arch(0, y - 0.006, 0.148, 0.262, high ? 12 : 6), -0.01, 0.012, P.linen, at)
  upright(s, arch(0, y, 0.118, 0.24, high ? 12 : 6), 0, 0.016, windowPane, at)
  for (const across of [-0.02, 0.02]) put([x + across - 0.002, x + across + 0.002], [y, y + 0.215], [z + 0.014, z + 0.02], P.linen, { bevel: 0 })
  for (const up of [0.06, 0.12, 0.18]) put([x - 0.057, x + 0.057], [y + up - 0.002, y + up + 0.002], [z + 0.014, z + 0.02], P.linen, { bevel: 0 })
  for (const side of [-1, 1]) sashWindow(s, at, { x: side * 0.122, y, width: 0.07, height: 0.17, frame: P.linen, bars: [1, 3] })
  put([x - 0.18, x + 0.18], [y - 0.022, y - 0.006], [z - 0.01, z + 0.026], quoin)
}

/** The open undercroft where the market was held, with its stair core and door. */
function undercroft(s: Sculptor, x: number, high: boolean, put: Put): void {
  put([x - HALF, x + HALF], [0.08, FLOOR], [BACK, 0], ashlar)
  const steps = 5
  for (let i = 0; i < steps; i++) put([x - 0.4, x + 0.4], [0.08, FLOOR - (i * 0.1) / steps], [-0.01, 0.045 + i * 0.045], P.paleStone)
  for (const side of [-1, 1]) {
    for (const z of [-0.07, BACK / 2, BACK + 0.07]) put([x + side * 0.44 - 0.06, x + side * 0.44 + 0.06], [FLOOR, LINTEL], [z - 0.07, z + 0.07], quoin)
    for (const z of [-0.34, -0.9]) column(s, new Vector3(x + side * 0.45, FLOOR, z), LINTEL - FLOOR, 0.032, P.plaster, high)
  }
  for (const z of [-0.07, BACK + 0.07]) {
    for (const across of [-0.32, -0.11, 0.11, 0.32]) column(s, new Vector3(x + across, FLOOR, z), LINTEL - FLOOR, 0.032, P.plaster, high)
  }
  turned(s, [[0.21, FLOOR], [0.21, LINTEL]], new Vector3(x, 0, -0.62), high ? 24 : 12, P.warmWall)
  put([x - 0.055, x + 0.055], [FLOOR, FLOOR + 0.24], [-0.44, -0.4], P.timberDark)
  put([x - HALF + 0.03, x + HALF - 0.03], [LINTEL - 0.012, LINTEL + 0.01], [BACK + 0.03, -0.03], P.warmCeiling, { bevel: 0 })
}

/** The council room above, its pediments and its slate roof. */
export function hall(s: Sculptor, x: number, high: boolean): void {
  const put = placer(s, high ? 0.005 : 0)
  undercroft(s, x, high, put)
  put([x - HALF, x + HALF], [LINTEL, EAVES], [BACK, 0], ashlar)
  put([x - HALF - 0.012, x + HALF + 0.012], [LINTEL, LINTEL + 0.03], [BACK - 0.012, 0.012], P.plaster)
  put([x - HALF - 0.035, x + HALF + 0.035], [EAVES, EAVES + 0.03], [BACK - 0.035, 0.035], quoin)

  // rusticated stones climb each corner
  const courses = high ? 9 : 5
  for (let i = 0; i < courses; i++) {
    const y = LINTEL + 0.035 + (i * (EAVES - LINTEL - 0.035)) / courses
    const width = i % 2 ? 0.09 : 0.06
    for (const side of [-1, 1]) {
      const corner = x + side * HALF
      const across = side < 0 ? [corner - 0.008, corner + width] as const : [corner - width, corner + 0.008] as const
      put(across, [y, y + 0.04], [-width, 0.008], quoin)
      put(across, [y, y + 0.04], [BACK - 0.008, BACK + width], quoin)
    }
  }

  const gable = facing(x, 0, 0)
  const base = EAVES + 0.03
  upright(s, [[-HALF, base], [HALF, base], [0, APEX - 0.02]], BACK, 0, ashlar, gable)
  for (const side of [-1, 1]) {
    const slope = [[side * (HALF + 0.04), base], [0, APEX], [0, APEX + 0.025], [side * (HALF + 0.06), base + 0.012]] as const
    upright(s, slope, BACK - 0.03, 0.0, slate, gable)
    upright(s, slope, 0, 0.04, quoin, gable)
  }
  // the lord of the manor's arms in the pediment, and the oval date stone below the window
  upright(s, [[-0.045, 1.17], [-0.045, 1.115], [0, 1.065], [0.045, 1.115], [0.045, 1.17], [0, 1.185]], 0, 0.018, P.plaster, gable)
  upright(s, [[-0.018, 1.155], [-0.018, 1.12], [0, 1.095], [0.018, 1.12], [0.018, 1.155]], 0.018, 0.026, quoin, gable)
  const segments = high ? 16 : 10
  upright(s, oval(0.632, 0.075, 0.036, segments), 0, 0.01, quoin, gable)
  upright(s, oval(0.632, 0.062, 0.027, segments), 0.01, 0.014, P.plaster, gable)
  venetianWindow(s, put, x, 0, high)

  for (const side of [-1, 1]) {
    const wall = facing(x + side * HALF, BACK / 2, (side * Math.PI) / 2)
    for (const along of [-0.36, 0, 0.36]) sashWindow(s, wall, { x: along, y: 0.69, width: 0.11, height: 0.2, frame: P.linen, bars: [2, 3] })
  }
  const rear = facing(x, BACK, Math.PI)
  for (const [across, width] of [[-0.15, 0.08], [0, 0.12], [0.15, 0.08]]) sashWindow(s, rear, { x: across, y: 0.69, width, height: 0.2, frame: P.linen, bars: [1, 3] })
}
