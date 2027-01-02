import type { Shown } from '../kind'
import { finishes, TOWN } from './finishes'
import { BROOK, DAVIES, DOOR, MIDDLE, NORTH, over, TOWER, TURN, WEST, WING } from './measures'

const [, TV] = TOWER.middle

export const shown: Shown = {
  turn: TURN,
  // the longest evenings of the year, when the sun goes down in the north-west and reaches the main front at all: only its top storeys
  air: { hour: 'dusk', day: 172, up: 5, haze: 26, change: { top: '#36407f', mid: '#8a73a6', fog: '#e0a67c' } },
  views: {
    door: { from: [-53.2, over(2.5), -41.6], to: [-35, over(8.5), -31.1], lens: 63 },
    entrance: { from: [DOOR + 0.6, over(1.8), NORTH - 14.4], to: [DOOR, over(5.4), NORTH], lens: 50 },
    front: { from: [-45, over(6), -31.6], to: [-5, over(9.2), NORTH - 1.4], lens: 36 },
    side: { from: [-52.5, over(2.2), 14], to: [WEST, over(10), -12], lens: 52 },
    wing: { from: [35.4, over(2.2), NORTH - 15.4], to: [WING + 5, over(9.2), NORTH], lens: 56 },
    roofs: { from: [-66, over(48), -109], to: [-8, over(18), -4], lens: 40 },
  },
  upright: {
    door: { from: [-53, over(2), -37.6], to: [-32.6, over(10.6), NORTH], lens: 44 },
    entrance: { from: [DOOR + 0.3, over(1.7), NORTH - 11.6], to: [DOOR, over(4.8), NORTH], lens: 42 },
    front: { from: [-38, over(3.4), -31.4], to: [-10, over(9.6), NORTH - 2.4], lens: 36 },
    side: { from: [-50.6, over(2), 11], to: [WEST, over(10.4), -7], lens: 42 },
    wing: { from: [33, over(1.9), NORTH - 12], to: [WING + 6, over(9), NORTH], lens: 40 },
  },
  hand: { round: 74, up: [-20, 70], away: [16, 420], above: over(1.7), reach: 120 },
  pools: [
    { at: [DOOR, over(3.1), NORTH - 3.4], power: 9, reach: 16 }, { at: [WEST - 3.4, over(4.5), TV + 3], power: 3, reach: 12 }, { at: [(WING + 39.5) / 2, over(3), NORTH - 2.6], power: 3, reach: 11 }, { at: [DAVIES.middle + 6, over(5), BROOK.middle + 6], power: 3, reach: 14 },
    { at: [DOOR - 8, over(2.3), NORTH - 2.4], power: 1.6, reach: 9 }, { at: [WEST - 2.6, over(3), 11.9], power: 2, reach: 9 },
  ],
  washes: [
    // what the lamps under the awnings throw on the brick behind them
    { low: [-29, 0.3, NORTH - 2], high: [MIDDLE.from, 4.4, NORTH + 1], way: [0, -0.3, 1], colour: '#ffcf96', strength: 0.34, fades: 30 }, { low: [MIDDLE.to, 0.3, NORTH - 2], high: [5.6, 4.4, NORTH + 1], way: [0, -0.3, 1], colour: '#ffcf96', strength: 0.34, fades: 30 },
    { low: [MIDDLE.from - 0.3, 0.2, NORTH - 2.6], high: [MIDDLE.to + 0.3, 30, NORTH + 1], way: [0, 0.35, 1], colour: '#ffcf96', strength: 0.42, fades: 9 }],
  shadows: { middle: [-18, -14], reach: 95 },
  town: TOWN,
  finishes,
}
