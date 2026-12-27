import { facing, placer } from '../../kit/placing/placer'
import { arch, upright } from '../../kit/shapes/upright'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { casement } from './casement'
import * as F from './finishes'
import { GROUND, LOWER, MIDDLE, RANGE, UPPER, WING } from './plan'

/** The side the drive comes to: an oak door in a round brick arch, and the tall window that lights the stairs. */
export function entranceFront(s: Sculptor, high: boolean): void {
  const face = facing(MIDDLE, RANGE.back, Math.PI)
  const put = placer(s, high ? 0.002 : 0, face)
  const [door, steps] = [-0.07, high ? 10 : 6]
  upright(s, arch(door, GROUND - 0.03, 0.17, 0.27, steps), -0.004, 0.03, F.softBrick, face)
  upright(s, arch(door, GROUND + 0.02, 0.13, 0.2, steps), 0.03, 0.034, F.paleBrick, face)
  upright(s, arch(door, GROUND + 0.02, 0.1, 0.182, steps), 0.034, 0.038, F.oakDoor, face)
  put([door - 0.018, door + 0.018], [GROUND + 0.125, GROUND + 0.15], [0.036, 0.0405], F.pane, { bevel: 0 })
  put([door - 0.1, door + 0.1], [GROUND - 0.03, GROUND + 0.02], [0, 0.085], F.flagstone)
  for (const side of [-1, 1]) {
    put([door + side * 0.105 - 0.007, door + side * 0.105 + 0.007], [GROUND + 0.15, GROUND + 0.18], [-0.002, 0.014], P.bulb, { bevel: 0 })
    put([door + side * 0.105 - 0.011, door + side * 0.105 + 0.011], [GROUND + 0.18, GROUND + 0.186], [-0.002, 0.018], P.bronze, { bevel: 0 })
  }
  casement(s, face, { x: 0.12, y: GROUND + 0.13, width: 0.1, height: 0.29, lights: 2, bars: 7 }, high)
  casement(s, face, { x: door, ...UPPER, width: 0.12, lights: 3 }, high)
  for (const side of [-1, 1]) {
    const wing = facing(MIDDLE + side * WING.offset, WING.back, Math.PI)
    for (const floor of [LOWER, UPPER]) casement(s, wing, { x: 0, ...floor, width: 0.24, lights: 4 }, high)
  }
}
