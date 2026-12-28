import type { Detail } from '../materials/solid'
import { hull, smooth } from '../kit/shapes/hull'
import type { HullShape } from '../kit/shapes/hull'
import { box } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import { prism } from '../sculpt/prism'
import type { PlanPoint } from '../sculpt/prism'
import type { Sculptor } from '../sculpt/Sculptor'

/** Metres: x runs from the stern to the bow, y up from the waterline. */
const TENDER = 14
export const TENDER_DECK = 1

const cabinGlass = finish('#8d6a62', 0.12, { glow: 1.2 })
const bootStripe = finish('#2a1a3a', 0.5)

const shape: HullShape = {
  side: (t, h) => 2 * (0.88 + 0.12 * smooth(0, 0.3, t)) * Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55) ** 2.4) * (0.84 + 0.16 * Math.max(0, h)),
  sheer: (t) => 1.15 + 0.5 * smooth(0.25, 1, t),
  x: (t, h) => TENDER * t - 1.2 * Math.max(0, h) * smooth(0.65, 1, t),
}

const cabin = (aft: number, fore: number, half: number): PlanPoint[] => [
  [aft, half], [fore - 1.8, half], [fore - 0.5, half * 0.7], [fore, half * 0.3], [fore, -half * 0.3], [fore - 0.5, -half * 0.7], [fore - 1.8, -half], [aft, -half],
]

/** The boat that runs guests out to Aqualot, in her own white, teak and dark glass, with her bow that leans back. */
export function tender(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  hull(s, shape, [
    { from: () => -0.4, to: () => 0.18, rows: 1, finish: bootStripe },
    { from: () => 0.18, to: shape.sheer, rows: 2, finish: P.hullWhite },
  ], high ? 24 : 12, 0.15, P.teak)
  prism(s, cabin(4.6, 10.6, 1.5), TENDER_DECK, TENDER_DECK + 0.5, P.hullWhite)
  prism(s, cabin(4.7, 10.4, 1.42), TENDER_DECK + 0.5, TENDER_DECK + 1.45, cabinGlass)
  prism(s, cabin(3.5, 10.7, 1.6), TENDER_DECK + 1.45, TENDER_DECK + 1.65, P.hullWhite)
  // a sofa round the after deck, and the bathing platform
  box(s, [0.7, 1.4], [TENDER_DECK, TENDER_DECK + 0.6], [-1.3, 1.3], P.linen, { bevel: high ? 0.08 : 0 })
  for (const side of [-1, 1]) box(s, [1.4, 3], [TENDER_DECK, TENDER_DECK + 0.45], [side * 1.05 - 0.3, side * 1.05 + 0.3], P.linen, { bevel: high ? 0.08 : 0 })
  box(s, [-0.9, 0.3], [0.3, 0.42], [-1.5, 1.5], P.teak)
}
