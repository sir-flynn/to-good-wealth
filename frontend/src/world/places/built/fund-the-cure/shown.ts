import type { Shown } from '../kind'
import { finishes } from './finishes'
import { POOL, TURN } from './measures'

export const shown: Shown = {
  turn: TURN,
  // the first of May, for the blossom: the sun goes down on the left as one arrives, so that the front stands in shade and shines from inside
  air: { hour: 'dusk', day: 121, up: 3, haze: 1.5 },
  views: {
    door: { from: [6.8, 2.6, 99], to: [0.2, 10.2, 5], lens: 41 },
    microscope: { from: [13.8, 7.5, 40.5], to: [16.7, 7.35, 27], lens: 27 },
    helix: { from: [-6.2, 1.8, 69.5], to: [0.6, 5.2, 50], lens: 48 },
    garden: { from: [-29, 1.9, 69], to: [-19, 3.6, 46], lens: 46 },
    restaurant: { from: [-33, 23, 44], to: [-18, 18.4, 18], lens: 40 },
    street: { from: [6.6, 2.1, 24.6], to: [-2.2, 6.1, -4], lens: 62 },
    above: { from: [64, 95, 150], to: [-4, 2, -4], lens: 38 },
  },
  upright: {
    door: { from: [1.8, 1.9, 69.5], to: [0, 7.8, 24], lens: 40 },
    helix: { from: [-4.6, 1.7, 66.5], to: [0.4, 5.6, 50], lens: 36 },
    garden: { from: [-25.5, 1.6, 64.6], to: [-21.6, 3.4, 50], lens: 33 },
    street: { from: [5.6, 2, 24.6], to: [-0.6, 5.6, 2], lens: 40 },
    above: { from: [50, 92, 128], to: [-2, 2, 6], lens: 36 },
  },
  hand: { round: 180, up: [1, 72], away: [57, 700] },
  pools: [
    { at: [POOL.at[0], 1.4, POOL.at[1] + 2.6], power: 5, reach: 16 }, { at: [0, 4.4, 30.5], power: 9, reach: 26 }, { at: [-22, 1.6, 57.5], power: 4, reach: 13 }, { at: [0, 9, 14], power: 9, reach: 24 },
    { at: [20.5, 2.2, 50.6], power: 3, reach: 10 }, { at: [-20, 20.4, 22], power: 4, reach: 14 },
  ],
  shadows: { middle: [0, 30], reach: 120 },
  finishes,
}
