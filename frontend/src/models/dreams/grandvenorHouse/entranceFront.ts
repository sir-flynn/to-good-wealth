import { facing, placer } from '../../kit/placing/placer'
import type { Sculptor } from '../../sculpt/Sculptor'
import { cornice, pediment, pilaster, rustication, sash } from './details'
import * as F from './finishes'
import { CORNICE, FRONT, GROUND, HALF, LOWER, UPPER } from './plan'
import { portico } from './portico'

const BAY = 0.49
/** The middle windows upstairs reach only as far as the white frieze. */
const UNDER_FRIEZE = { ...UPPER, height: 0.193 }

/** Red brick, eight windows wide: a pedimented centre on four pilasters, a white frieze and the curved porch. */
export function entranceFront(s: Sculptor, high: boolean): void {
  const face = facing(0, FRONT, 0)
  const centre = facing(0, FRONT + 0.03, 0)
  const put = placer(s, high ? 0.003 : 0)

  put([-BAY, BAY], [0.06, CORNICE - 0.01], [FRONT - 0.02, FRONT + 0.03], F.redBrick)
  put([-HALF - 0.012, HALF + 0.012], [0.06, GROUND + 0.03], [FRONT - 0.02, FRONT + 0.012], F.rubbedBrick)
  for (const x of [-0.435, -0.215, 0.215, 0.435]) pilaster(s, centre, x, [GROUND, CORNICE - 0.125], high)
  put([-BAY - 0.004, BAY + 0.004], [CORNICE - 0.125, CORNICE - 0.05], [FRONT - 0.02, FRONT + 0.052], F.portland)

  for (const side of [-1, 1]) {
    for (const [x, on] of [[0.325, centre], [0.65, face], [0.86, face]] as const) {
      const width = x < BAY ? 0.086 : 0.1
      sash(s, on, side * x, LOWER, high, { width })
      sash(s, on, side * x, x > BAY ? UPPER : UNDER_FRIEZE, high, { width, keystone: x > BAY })
      if (high && x > BAY) put([side * x - 0.05, side * x + 0.05], [UPPER.y - 0.062, UPPER.y - 0.022], [FRONT - 0.01, FRONT + 0.006], F.rubbedBrick, { bevel: 0 })
    }
    sash(s, centre, side * 0.105, UNDER_FRIEZE, high, { width: 0.1, keystone: false })
    rustication(s, face, side * HALF, side > 0 ? -1 : 1, [GROUND + 0.03, CORNICE - 0.06], high)
    rustication(s, face, side * (BAY + 0.012), side > 0 ? 1 : -1, [GROUND + 0.03, CORNICE - 0.06], high)
    cornice(s, face, side > 0 ? [BAY + 0.05, HALF] : [-HALF, -BAY - 0.05], CORNICE, high, true)
  }
  cornice(s, facing(0, FRONT + 0.05, 0), [-BAY, BAY], CORNICE, high, true)
  pediment(s, facing(0, FRONT + 0.05, 0), BAY, CORNICE, 1.19, 0.42, high, true)
  portico(s, high)
}
