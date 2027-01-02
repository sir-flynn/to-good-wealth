import type { Shown } from '../kind'
import { finishes } from './glow'
import { land, over, TURN } from './measures'

export const shown: Shown = {
  turn: TURN,
  // the longest evenings: the sun goes down behind the ridge on the left, and the house begins to shine
  air: { hour: 'dusk', day: 172, up: 9, haze: 1.5, change: { sky: 1.15, ground: '#56484a' } },
  views: {
    door: { from: over(7, 2.6, 39.8), to: over(-0.2, 5, 0.7), lens: 46 },
    balcony: { from: over(-3.6, 5.45, -3.7), to: over(-0.6, 1.4, 42), lens: 62 },
    corner: { from: over(13.4, 1.7, 2.2), to: over(-4, 2.1, 0.4), lens: 55 },
    above: { from: [42, 62, 74], to: over(0, 2, 1), lens: 36 },
    pool: { from: over(-11.2, 1.75, 11.6), to: over(3.4, 3.4, -0.5), lens: 52 },
    city: { from: over(5, 6.4, 31), to: over(9, 5.3, 43), lens: 19.5 },
  },
  upright: {
    door: { from: over(-2.6, 5, 36), to: over(-5.4, 2.9, 0), lens: 29 },
    corner: { from: over(12.6, 1.7, 2.1), to: over(-4, 3, 0), lens: 36 },
    balcony: { from: over(-3.2, 5.45, -3.3), to: over(-1.6, 4.6, 5), lens: 36 },
    pool: { from: over(-10.9, 1.9, 11.6), to: over(1.4, 4.2, -0.5), lens: 30 },
    city: { from: over(4, 6.4, 30), to: over(9.6, 5.5, 42), lens: 13 },
  },
  // not behind the house, where the hill is, and no nearer than the ends of its floors
  hand: { round: 92, up: [3, 70], away: [24, 500], above: 2 },
  pools: [
    { at: [-1.3, 4.8 - land(0, 1), 1.9], power: 3, reach: 16 }, { at: [-13.4, 0.9 - land(-13, 7), 8.4], power: 2.4, reach: 11 }, { at: [3, -2 - land(3, 13), 15], power: 2.6, reach: 20 },
    { at: [17.4, 1.1 - land(17, 6), 6], power: 2, reach: 11 }, { at: [-21.4, 0.9, -5.6], power: 2.4, reach: 13 }, { at: [-19, 0.9, -11.4], power: 2, reach: 9 },
  ],
  shadows: { middle: [0, 6], reach: 75 },
  finishes,
}
