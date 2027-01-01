import type { Shown } from '../kind'
import { finishes } from './finishes'
import { ARRIVAL, TURN } from './measures'

export const shown: Shown = {
  // a Friday in September after lessons: the sun stands low along the street, behind whoever arrives, and reaches the gables and the turret
  air: { hour: 'dusk', day: 265, up: 5, haze: 1.4, change: { top: '#3f3f7c', sun: '#ffac6e' } },
  turn: TURN,
  views: {
    door: ARRIVAL,
    ring: { from: [-2.5, 2.5, 16.4], to: [0.6, 5.6, 3], lens: 52 },
    lesson: { from: [4.9, 1.8, 12.9], to: [10.4, 1.3, 12.5], lens: 40 },
    market: { from: [22, 3, 29.5], to: [57, 6.4, 14], lens: 46 },
    above: { from: [-46, 55, 104], to: [10, 2, 0], lens: 42 },
    gardens: { from: [-41, 2.3, 41], to: [3, 13, 2], lens: 46 },
  },
  upright: {
    door: { from: [-13.4, 4.3, 26], to: [-0.5, 10.6, 3.5], lens: 62 },
    ring: { from: [-0.5, 2.5, 15.6], to: [0.2, 7, 3], lens: 62 },
    lesson: { from: [5.9, 1.75, 13.1], to: [10.4, 1.75, 12.2], lens: 42 },
    market: { from: [31, 2.8, 28.2], to: [51, 6.6, 15], lens: 50 },
    gardens: { from: [-35.6, 2.2, 36.6], to: [0.5, 11.5, 2], lens: 42 },
  },
  hand: { round: 76, up: [1, 65], away: [38, 420] },
  pools: [
    { at: [0, 4.4, 11], power: 9, reach: 20 }, { at: [-14, 3.4, 9], power: 7, reach: 16 }, { at: [14, 3.4, 9], power: 7, reach: 16 }, { at: [0, 3.6, 5.6], power: 4, reach: 12 },
    { at: [34, 5, 22], power: 9, reach: 20 }, { at: [-32, 5, 21], power: 9, reach: 20 },
  ],
  washes: [
    { low: [-21, 0, -1], high: [21, 15, 6], way: [0, 0.3, -1], colour: '#ffcf96', strength: 0.13, fades: 9 },
  ],
  shadows: { middle: [5, 5], reach: 135 },
  town: { trim: '#cfc6b2', shops: 0.3 },
  water: { colour: '#3f4a52', metal: 0.7 },
  finishes,
}
