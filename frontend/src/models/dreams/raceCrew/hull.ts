import type { Finish } from '../../sculpt/finish'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { hull, smooth } from '../../kit/shapes/hull'
import type { HullShape } from '../../kit/shapes/hull'

// Metres, after the twelve metre boats of the 1960s to 1980s: 19.5 overall, 13.5 on the waterline, 3.7 in the beam.
export const LENGTH = 19.5
export const DECK = 1.2
export const MAST_X = 11.2

const antifoul = finish('#6b3f4a', 0.5)
const bootTop = finish('#e2d4dc', 0.4)

export const twelve: HullShape = {
  side: (t, h) => {
    const body = t < 0.46 ? 0.42 + 0.58 * Math.sin((t / 0.46) * (Math.PI / 2)) : Math.max(0, 1 - ((t - 0.46) / 0.54) ** 2.2)
    const below = h < 0 ? Math.sqrt(Math.max(0, 1 - (h / -1.6) ** 2)) : 1
    return 1.85 * body * (0.88 + 0.12 * Math.max(0, h)) * below
  },
  sheer: (t) => 1.12 + 0.34 * smooth(0.35, 1, t) + 0.04 * (1 - t),
  // long overhangs at both ends, and a stern cut away forwards
  x: (t, h) => {
    const under = Math.max(0, 1 - h) ** 1.4
    const aft = 0.15 * under + 0.035 * h
    const fore = 1 - 0.16 * under
    return LENGTH * (aft + (fore - aft) * t)
  },
}

export function twelveHull(s: Sculptor, stations: number, topsides: Finish): void {
  hull(s, twelve, [
    { from: () => -1.15, to: () => 0.04, rows: 3, finish: antifoul },
    { from: () => 0.04, to: () => 0.2, rows: 1, finish: bootTop },
    { from: () => 0.2, to: (t) => twelve.sheer(t) - 0.12, rows: 3, finish: topsides },
    { from: (t) => twelve.sheer(t) - 0.12, to: twelve.sheer, rows: 1, finish: P.teak },
  ], stations, 0.05, P.timberDeck)
}
