import type { Shown } from '../kind'
import type { Wash } from '../../kit/finishes/rich'
import { finishes } from './finishes'
import { bearing, over, TURN } from './measures'

/** A camera by its bearing from amidships, its distance and its height over the water. */
const from = (degrees: number, away: number, y: number) => {
  const [u, v] = bearing(degrees, away)
  return [u, over(y), v] as const
}

/** Lamps at the foot of the museum, which shine up its front. It stands at `atMuseum(0, 0)`, written out here so that the page need not work out the Rock. */
const museumWash: Wash = { low: [-12, 5, -797], high: [112, 92, -673], way: [0.93, 0.4, -0.38], colour: '#ffe0ae', strength: 0.62, fades: 90 }

export const shown: Shown = {
  // an evening in early autumn: the sun goes down over the saddle of the hills behind her
  air: { hour: 'dusk', day: 238, haze: 1.8 },
  turn: TURN,
  views: {
    door: { from: from(104, 101, 15), to: [-4, over(12), 0], lens: 46 },
    water: { from: from(158, 90, 2.5), to: [-44, over(5), 0], lens: 50 },
    bow: { from: from(350, 104, 9), to: [14, over(9.5), 0], lens: 38 },
    above: { from: from(106, 138, 74), to: from(282, 34, 4), lens: 52 },
    steps: { from: [-84, over(6), 13], to: [-36, over(6.5), -1], lens: 44 },
    pool: { from: [-41, over(10.5), 3.4], to: [-14, over(8.2), -0.6], lens: 54 },
    shore: { from: from(120, 60, 40), to: from(262, 700, 40), lens: 24 },
  },
  upright: {
    door: { from: from(127, 126, 19), to: [-17, over(12.5), 0], lens: 32 },
    steps: { from: [-82, over(5), 8], to: [-40, over(8), 0], lens: 30 },
    pool: { from: [-42.5, over(10.5), 2.6], to: [-14, over(9.6), 0], lens: 40 },
    water: { from: from(152, 92, 3), to: [-30, over(10), 0], lens: 32 },
    bow: { from: from(345, 118, 10), to: [20, over(10), 0], lens: 28 },
    above: { from: from(118, 138, 82), to: from(290, 40, 6), lens: 38 },
    shore: { from: from(120, 60, 40), to: from(247, 740, 52), lens: 20 },
  },
  hand: { round: 180, up: [5, 75], away: [40, 600], above: over(1.8) },
  pools: [{ at: [-45, over(6), 4], power: 6, reach: 24 }, { at: [-22, over(9), 0], power: 6, reach: 24 }],
  washes: [
    { low: [-62, -1, -12], high: [60, 26, 24], way: [0.45, 0.25, -1], colour: '#ffe2bd', strength: 0.18, fades: 40 },
    { low: [-60, -1, -12], high: [60, 26, 12], way: [0.45, 0.25, 1], colour: '#ffe2bd', strength: 0.18, fades: 40 },
    museumWash,
  ],
  shadows: { middle: [0, 0], reach: 80 },
  finishes,
}
