import type { Shown } from '../kind'
import { finishes } from './finishes'
import { TURN, UNDER } from './measures'

/** Cameras count from the land of the map, which lies a little under our paving. */
const over = (y: number) => y + UNDER

export const shown: Shown = {
  turn: TURN,
  // half past five on an afternoon in June: the sun stands over the west bank and strikes the front square on
  air: {
    hour: 'golden', day: 172, up: 31, haze: 1.1,
    change: { top: '#4f83b8', mid: '#8fb4d3', low: '#d9e2e2', cloud: '#ffffff', cloudy: 0.45, sun: '#ffe4bd', power: 4.8, sky: 0.72, ground: '#8a7c64', fog: '#b9cad3', lit: 0.14, exposure: 1.16, window: '#86a9c6', grey: 0.42, pale: 0.55 },
  },
  views: {
    door: { from: [-0.84, over(2), 27.2], to: [0, over(6), 5.5], lens: 52 },
    table: { from: [0.7, over(1.75), 18.9], to: [2.5, over(1.75), 13], lens: 48 },
    under: { from: [0.7, over(2.45), 0.5], to: [0.1, over(1.3), 16], lens: 58 },
    raised: { from: [-15, 24.5, 38], to: [0.5, over(11.2), -2], lens: 47 },
    steps: { from: [-105, 4.6, -147], to: [-90, 9, 10], lens: 50 },
    harbour: { from: [42, 3.1, 217.5], to: [-8, 9.5, -60], lens: 33 },
  },
  upright: {
    door: { from: [-0.6, over(2.2), 23], to: [0.35, over(6.1), 5.5], lens: 46 },
    table: { from: [0.9, over(1.9), 19], to: [2.2, over(2.6), 13], lens: 50 },
    under: { from: [0.1, over(2.2), 2.1], to: [0.35, over(1.6), 16], lens: 46 },
    raised: { from: [-9, 22, 33], to: [0.4, over(10.5), 0], lens: 42 },
    steps: { from: [-105, 4.4, -147], to: [-112, 7, -20], lens: 44 },
    harbour: { from: [44, 2.7, 214], to: [-21, 15, -60], lens: 22 },
  },
  hand: { round: 56, up: [-16, 70], away: [15, 320], above: 2.3, reach: 60 },
  shadows: { middle: [0, 4], reach: 62 },
  town: { trim: '#e6e1d4', shops: 0.2 },
  water: { colour: '#5d7f8c', metal: 0.75, waves: 1.2 },
  finishes,
}
