import type { Shown } from '../kind'
import { finishes } from './finishes'
import { DOOR, FIRE, POOL } from './measures'

export const shown: Shown = {
  // a quarter to six in the middle of May, after the rains: the sun goes down a little to the north of west, behind the tent
  air: { hour: 'golden', day: 135, up: 11, haze: 2.3, change: { top: '#40669f', mid: '#98a0b0', low: '#f2b063', sun: '#ffb469', cloud: '#f6c49a', fog: '#cfa98a', ground: '#7a6440', cloudy: 0.56, lit: 0.85 } },
  views: {
    door: { from: [DOOR[0], 2.1, DOOR[1]], to: [-14, 5.95, 4.9], lens: 47 },
    leopard: { from: [-4.4, 5, 9.5], to: [-9.75, 4.85, 8.1], lens: 27 },
    friends: { from: [-5.7, 2.5, 11.5], to: [-11.2, 1.9, 14.8], lens: 38 },
    camp: { from: [-3.2, 1.9, 1.2], to: [-15, 2.2, -5.6], lens: 46 },
    bed: { from: [-23.81, 2.6, -9.79], to: [-17.5, 1.25, -7.39], lens: 56 },
    water: { from: [-22.5, 2.5, 3.6], to: [-54, 1.5, -3.2], lens: 34 },
    kopje: { from: [67, 12.2, 61], to: [8, -2.5, 15], lens: 42 },
    rocks: { from: [33, 2.2, 42], to: [53.5, 4.4, 53.6], lens: 40 },
  },
  upright: {
    door: { from: [7.8, 2, 6.4], to: [-11.5, 5.1, 9.2], lens: 42 },
    leopard: { from: [-5, 5, 9.1], to: [-9.7, 4.75, 8.6], lens: 24 },
    friends: { from: [-3.4, 2.5, 7.8], to: [-11, 2.1, 15.1], lens: 27 },
    camp: { from: [-3.2, 1.9, 1.2], to: [-15, 2.6, -5.9], lens: 30 },
    bed: { from: [-23.1, 2.5, -9.5], to: [-17.5, 1.75, -7.39], lens: 38 },
    kopje: { from: [67, 13.4, 61], to: [8, 0.5, 15], lens: 28 },
    rocks: { from: [38.5, 2, 45], to: [53.5, 3.9, 53.6], lens: 28 },
    water: { from: [-22.5, 2.5, 3], to: [-54, 2.2, -4], lens: 24 },
  },
  water: { colour: '#8f744f', metal: 0.95, rough: 0.09, waves: 0.8 },
  hand: { round: 175, up: [-14, 60], away: [13.5, 220], above: 2 },
  // the lamps by the bed, the fire, and the lanterns before the tent
  pools: [{ at: [-22.2, 2.5, -9.6], power: 2.2, reach: 9 }, { at: [FIRE[0], 0.75, FIRE[1]], power: 2.6, reach: 8 }, { at: [-14.2, 2.2, -6], power: 1.1, reach: 7 }, { at: [-41, 2, -37], power: 1.6, reach: 9 }, { at: [-38, 2, -54], power: 1.6, reach: 9 }],
  mirror: [POOL.at[0], 0.57, POOL.at[1]],
  shadows: { middle: [-8, 4], reach: 72 },
  finishes,
}
