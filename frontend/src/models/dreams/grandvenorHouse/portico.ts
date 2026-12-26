import { Vector3 } from 'three'
import { panel } from '../../kit/placing/panel'
import { facing, placer } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'
import type { ProfilePoint } from '../../kit/shapes/upright'
import { column } from '../../kit/turned/smooth'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { ballFinial } from './details'
import * as F from './finishes'
import { FRONT, GROUND } from './plan'

/** The middle of the house stands forward of the rest. */
const WALL = FRONT + 0.03
const FLOOR = GROUND + 0.045
const HEAD = 0.4
const OUT = 0.15

const segment = (half: number, foot: number, rise: number, steps: number): ProfilePoint[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * 2 - 1
    return [-t * half, foot + rise * (1 - t * t)]
  })

/** Paired columns under a curved pediment, black doors behind them and a flight of broad steps. */
export function portico(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.003 : 0)
  const face = facing(0, WALL, 0)
  const z = WALL + OUT

  for (let i = 0; i < 3; i++) put([-0.26 - i * 0.008, 0.26 + i * 0.008], [0.06, FLOOR - i * 0.015], [WALL, z + 0.045 + i * 0.035], F.portland)
  for (const side of [-1, 1]) {
    put([side * 0.31 - 0.035, side * 0.31 + 0.035], [0.06, GROUND + 0.075], [z + 0.03, z + 0.1], F.rubbedBrick)
    put([side * 0.31 - 0.042, side * 0.31 + 0.042], [GROUND + 0.075, GROUND + 0.09], [z + 0.023, z + 0.107], F.portland)
    ballFinial(s, side * 0.31, GROUND + 0.09, z + 0.065, 0.03, high)
    // a pair in front, and one against the wall behind them
    for (const x of [0.105, 0.165]) column(s, new Vector3(side * x, FLOOR, z), HEAD - FLOOR, 0.0185, F.portland, high)
    put([side * 0.135 - 0.045, side * 0.135 + 0.045], [FLOOR, HEAD], [WALL - 0.01, WALL + 0.022], F.portland)
  }

  // the entablature and its curved top
  put([-0.196, 0.196], [HEAD, HEAD + 0.042], [WALL - 0.01, z + 0.028], F.portland)
  put([-0.215, 0.215], [HEAD + 0.042, HEAD + 0.056], [WALL - 0.01, z + 0.045], F.portland)
  const steps = high ? 16 : 8
  upright(s, segment(0.2, HEAD + 0.056, 0.07, steps), -0.01, OUT + 0.026, F.portland, face)
  const [over, under] = [segment(0.224, HEAD + 0.056, 0.094, steps), segment(0.2, HEAD + 0.056, 0.07, steps)]
  upright(s, [...over, ...under.reverse()], -0.01, OUT + 0.046, F.portland, face)
  upright(s, [...segment(0.228, HEAD + 0.06, 0.1, steps), ...segment(0.224, HEAD + 0.056, 0.094, steps).reverse()], -0.01, OUT + 0.05, F.lead, face)

  // the doorway: lamplight from the hall, one leaf standing open
  put([-0.082, 0.082], [FLOOR, HEAD - 0.012], [WALL - 0.01, WALL + 0.012], F.sash)
  panel(s, [-0.07, 0.07], [FLOOR, HEAD - 0.024], 0.0135, P.warmWall, face)
  put([-0.07, 0.07], [HEAD - 0.085, HEAD - 0.077], [WALL + 0.01, WALL + 0.018], F.sash, { bevel: 0 })
  put([-0.07, 0.0], [FLOOR, HEAD - 0.085], [WALL + 0.01, WALL + 0.02], F.doorBlack)
  put([0.062, 0.07], [FLOOR, HEAD - 0.085], [WALL + 0.01, WALL + 0.075], F.doorBlack, { bevel: 0 })
  put([-0.012, -0.006], [FLOOR + 0.085, FLOOR + 0.1], [WALL + 0.02, WALL + 0.026], P.bulb, { bevel: 0 })
  if (high) {
    for (const y of [0.02, 0.11]) put([-0.058, -0.02], [FLOOR + y, FLOOR + y + 0.065], [WALL + 0.019, WALL + 0.0225], F.lead, { bevel: 0 })
    for (const x of [-0.035, 0, 0.035]) put([x - 0.0015, x + 0.0015], [HEAD - 0.077, HEAD - 0.024], [WALL + 0.012, WALL + 0.017], F.sash, { bevel: 0 })
  }
  put([-0.012, 0.012], [HEAD - 0.045, HEAD - 0.012], [z - 0.05, z - 0.026], P.bulb, { bevel: 0 })
}
