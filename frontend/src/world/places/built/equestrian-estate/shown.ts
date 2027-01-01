import type { Shown } from '../kind'
import { finishes } from './finishes'
import { TOWER, towards, TURN } from './measures'

const at = (bearing: number, far: number, y: number) => { const [u, v] = towards(bearing, far); return [u, y, v] as const }

export const shown: Shown = {
  turn: TURN,
  // the first evening of May, at seven as the clock says: the sun stands behind whoever arrives, and the whole front turns to gold
  air: { hour: 'golden', day: 121, up: 13, haze: 1.2 },
  views: {
    door: { from: at(268, 52, 6.5), to: [2, 3.5, TOWER.v], lens: 34 },
    yard: { from: [1.4, 1.75, 7.4], to: [-5.5, 2, -4.5], lens: 52 },
    jump: { from: [25, 1.7, 34.2], to: [9, 2.9, 12], lens: 46 },
    paddock: { from: [14.8, 2, 12.5], to: [32, 1.6, -8], lens: 46 },
    hill: { from: at(122, 78, 13), to: [3, 1.6, 4], lens: 36 },
    above: { from: [-44, 34, 62], to: [4, 0, 4], lens: 42 },
  },
  upright: {
    door: { from: [-7.4, 2.9, 37.5], to: [0.6, 5, TOWER.v], lens: 25 },
    yard: { from: [2, 1.75, 4.6], to: [-1, 4, -7], lens: 37 },
    jump: { from: [23, 1.7, 32.6], to: [10, 3, 14], lens: 32 },
    paddock: { from: [14.8, 2, 11.5], to: [29.5, 2.2, -5], lens: 30 },
    hill: { from: at(122, 74, 16), to: [2, 5, 0], lens: 29 },
  },
  hand: { round: 180, up: [3, 70], away: [32, 500] },
  pools: [{ at: [0, 3, -4.6], power: 3, reach: 15 }, { at: [0, 2.9, 7.2], power: 2, reach: 13 }, { at: [-6.6, 2.4, 0.2], power: 1.6, reach: 9 }, { at: [6.6, 2.4, 0.2], power: 1.6, reach: 9 }],
  washes: [{ low: [-2.6, 2.6, -11.2], high: [2.6, 9.8, -5.9], way: [0, 0.2, -1], colour: '#ffd9a8', strength: 0.12, fades: 7 }],
  shadows: { middle: [6, 8], reach: 95 },
  finishes,
}
