import type { Shown } from '../kind'
import { blades, boulder, coat, cobbles, dawn, duff, ember, forest, hearth, lake, mist, shingle, SKY, wood } from './looks'
import { TURN, wet } from './measures'

export const shown: Shown = {
  turn: TURN,
  // a July morning: the sun has come as far as the mountain's top, and the lamps still burn. It stands behind the woods, so that
  // trunks and smoke have a rim of light, and the shore lies in cool shade
  air: {
    hour: 'golden', day: 195, morning: true, haze: 1.2,
    change: {
      ...SKY, from: [0.9, 0.42, 0.12], cloud: '#ffcdb0', cloudy: 0.5, sun: '#ffb26a', power: 3.4, sky: 1.02, ground: '#4d4c55', fog: '#aea4ba', lit: 1, exposure: 1.25, window: '#c9bfd0', grey: 0.2, pale: 0.25,
    },
  },
  views: {
    door: { from: [21.5, wet(2.2), 65], to: [-6.5, 2.2, 9], lens: 24.5 },
    porch: { from: [-0.15, 2.9, 2.75], to: [-1.3, 7.2, 16], lens: 54 },
    dock: { from: [-12.6, wet(2.1), 31.5], to: [-8.2, wet(0.9), 37], lens: 48 },
    cabin: { from: [7.6, 2.9, 15.5], to: [0.3, 4.1, 2], lens: 46 },
    plane: { from: [8, wet(2.1), 46], to: [-0.5, wet(2.1), 32], lens: 40 },
    above: { from: [52, wet(36), 92], to: [0, 2, 12], lens: 40 },
  },
  upright: {
    door: { from: [-15, wet(2.1), 60], to: [-1.4, 5.4, 10], lens: 25 },
    porch: { from: [0.2, 2.9, 4.6], to: [-1.5, 6.6, 16], lens: 36 },
    dock: { from: [-11.6, wet(2.1), 30], to: [-8.3, wet(1), 37], lens: 30 },
    cabin: { from: [3.4, 2.9, 16], to: [0, 3.8, 2], lens: 30 },
    plane: { from: [6.5, wet(2.1), 50], to: [-0.6, wet(2.6), 32], lens: 24 },
  },
  hand: { round: 175, up: [1, 70], away: [16, 620], above: 2.9 },
  pools: [{ at: [0, 3.2, 4.1], power: 2.2, reach: 11 }, { at: [9.4, 1, 18.4], power: 2, reach: 9 }, { at: [-9.9, wet(1.5), 34.4], power: 1, reach: 8 }, { at: [0, 2.2, 7.8], power: 1, reach: 12 }, { at: [-3.8, wet(1.5), 28.6], power: 1, reach: 8 }, { at: [-6.2, wet(1.5), 25], power: 0.8, reach: 8 }],
  shadows: { middle: [0, 8], reach: 62 },
  finishes: { wood, duff, shingle, cobbles, boulder, coat, blades, forest, hearth, ember, lake: lake(640), 'lake small': lake(512), dawn, jet: mist },
}
