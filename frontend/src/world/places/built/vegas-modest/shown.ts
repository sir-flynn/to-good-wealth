import type { Shown } from '../kind'
import { finishes } from './glow'
import { land, over, TURN } from './measures'

export const shown: Shown = {
  turn: TURN,
  // the longest evenings: the sun stands almost straight behind the house, and every shadow runs towards whoever arrives
  air: { hour: 'dusk', day: 172, up: 9, haze: 0.6, change: { low: '#f08a3c', mid: '#8a5f92', top: '#1f2c68', cloud: '#cf7a78', cloudy: 0.6, sun: '#cc7e48', power: 5.6, ground: '#54423c', fog: '#9c7488', exposure: 1.36 } },
  views: {
    door: { from: over(-4.4, 5.6, 37.5), to: over(-0.3, 5.9, 0), lens: 41 },
    water: { from: over(-5.6, 2.65, 4.2), to: over(4, 2.5, -0.4), lens: 62 },
    bed: { from: over(-11, 1.9, 19.6), to: over(-1, 3.6, 0), lens: 50 },
    suite: { from: over(4.1, 10.9, -3.75), to: over(-2.2, 9.4, -25), lens: 58 },
    terrace: { from: over(15.4, 1.9, 13.6), to: over(1, 3.9, 0), lens: 54 },
    above: { from: over(-46.6, 50, 77.7), to: over(0, 2, 0), lens: 40 },
  },
  upright: {
    door: { from: over(-9, 2.5, 19), to: over(-7.4, 6, 0), lens: 31 },
    suite: { from: over(3.6, 10.9, -4.3), to: over(2, 10.35, -9.5), lens: 33 },
    bed: { from: over(-11, 1.7, 18.6), to: over(-5.6, 4.8, 0), lens: 30 },
  },
  hand: { round: 175, up: [3, 72], away: [29, 600], above: 1.8 },
  pools: [{ at: [-7.8, 1.3 - land(-7.8, 15), 15], power: 2.4, reach: 12 }, { at: [7.6, 1.4 - land(7, 10), 10], power: 2.4, reach: 12 }, { at: [-12, 2.4, 3.4], power: 2, reach: 10 }, { at: [-23, 2.2, -9], power: 2, reach: 10 }, { at: [16, 0.8, 4], power: 1.6, reach: 8 }, { at: [-19, 1, 3], power: 1.4, reach: 8 }],
  mirror: [2, 1, 4],
  water: { colour: '#15262b', metal: 0.35, rough: 0.05, waves: 0.22 }, // at Ultra, where the pool is a true mirror
  shadows: { middle: [0, 14], reach: 76 },
  finishes,
}
