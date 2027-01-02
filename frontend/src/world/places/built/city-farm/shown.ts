import type { Shown } from '../kind'
import { finishes } from './finishes'
import { ARRIVAL } from './measures'

export const shown: Shown = {
  // a dry midsummer evening: the sun comes low over the park, straight onto the barn
  air: { hour: 'golden', day: 172, up: 9, haze: 1.8 },
  views: {
    door: ARRIVAL,
    goats: { from: [-11.9, 1.75, 6.9], to: [-6.6, 1.1, 5.1], lens: 38 },
    register: { from: [-11.6, 1.35, 3.6], to: [-8.2, 1, 1.5], lens: 36 },
    egg: { from: [-20.5, 1.3, 6.3], to: [-17.5, 0.86, 3.5], lens: 32 },
    breakfast: { from: [-17.6, 1.7, 19], to: [-13.4, 1.15, 13.2], lens: 45 },
    barn: { from: [-15, 1.7, -10.4], to: [1, 3.5, -12.8], lens: 42 },
    beds: { from: [14.9, 2.1, 15.2], to: [20.6, 0.9, 3], lens: 44 },
    gate: { from: [-32, 1.7, 7.6], to: [-22.5, 2, 11], lens: 44 },
    above: { from: [-60, 48, -70], to: [18, 0, 8], lens: 40 },
  },
  upright: {
    door: { from: [-45.5, 3.8, -19.6], to: [-6.5, 4, -8.3], lens: 31 },
    goats: { from: [-10.5, 1.5, 6.3], to: [-6.5, 1.5, 4.5], lens: 32 },
    register: { from: [-11.9, 1.4, 2.4], to: [-8.2, 1.2, 0.75], lens: 34 },
    egg: { from: [-20.3, 1.2, 6.2], to: [-17.6, 1, 3.7], lens: 27 },
    breakfast: { from: [-18.3, 1.6, 18.2], to: [-14, 1.5, 13.6], lens: 34 },
    barn: { from: [-14, 1.6, -11.4], to: [1, 3.9, -13], lens: 33 },
    beds: { from: [16.3, 1.9, 12.6], to: [20.2, 1.2, 3], lens: 34 },
    gate: { from: [-31, 1.6, 8.6], to: [-22.5, 2.1, 11.2], lens: 28 },
  },
  hand: { round: 180, up: [1, 70], away: [9, 420] },
  pools: [{ at: [2.6, 3, -13], power: 11, reach: 19 }, { at: [-14, 2.7, 14], power: 3.2, reach: 11 }, { at: [20, 2.3, -16], power: 2.4, reach: 10 }],
  washes: [{ low: [-1.2, 0, -18], high: [13, 8, -8], way: [0.5, 0.35, 0], colour: '#ffbd78', strength: 0.6, fades: 6 }],
  shadows: { middle: [6, 0], reach: 95 },
  town: { trim: '#e2dccd', shops: 0.08 },
  finishes,
}
