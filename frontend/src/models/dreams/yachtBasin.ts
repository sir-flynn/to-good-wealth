import { box } from '../sculpt/box'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'

/** The level of the water in the basin, and of the paving beside it. */
export const WATER = 0.11
export const QUAY = 0.15
const BASE = 0.07

/** A plinth that holds water inside a stone kerb. */
export function basin(s: Sculptor, bevel: number): void {
  box(s, [-1.42, 1.42], [BASE, WATER], [-1.42, 1.42], P.poolWater, { glow: [0.08, 0.08] })
  box(s, [-1.48, 1.48], [0, BASE], [-1.48, 1.48], P.darkStone, { bevel })
  for (const side of [-1.405, 1.405]) {
    box(s, [-1.44, 1.44], [BASE, QUAY - 0.01], [side - 0.035, side + 0.035], P.paleStone, { bevel })
    box(s, [side - 0.035, side + 0.035], [BASE, QUAY - 0.01], [-1.37, 1.37], P.paleStone, { bevel })
  }
}
