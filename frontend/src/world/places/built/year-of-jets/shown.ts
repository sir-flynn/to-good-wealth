import type { Shown, Three } from '../kind'
import { finishes } from './glow'
import { BENCH, byJet, over, TURN, UPRIGHT, WATCHER } from './measures'
import { wet } from './wet'

/** A spot by the jet: to her left, up, and ahead of her middle. */
const near = (left: number, y: number, ahead: number): Three => {
  const [u, v] = byJet(left, ahead)
  return [u, over(y), v]
}

export const shown: Shown = {
  turn: TURN,
  // the sun is low in the north-west, behind the tail of the jet: it gilds her edges, and every shadow comes towards whoever looks
  air: {
    hour: 'golden', day: 160, up: 9, haze: 1.3,
    change: { top: '#2b4a92', mid: '#809ac6', low: '#ffa24e', cloud: '#ffd9b0', cloudy: 0.5, sun: '#ffbd7c', power: 5, sky: 0.78, ground: '#7c6a5c', fog: '#bfa9a8', lit: 1, exposure: 1, window: '#c8b0b4', grey: 0.3, pale: 0.4 },
  },
  views: {
    door: { from: [12.5, over(1.8), 44], to: [-3.8, over(4.7), 15], lens: 42 },
    steps: { from: near(12.6, 1.9, 21.5), to: near(1.4, 2.9, 7.6), lens: 34 },
    lunch: { from: [17.3, over(1.9), 37.4], to: [8.4, over(1.35), 33.2], lens: 42 },
    arches: { from: [24, over(5), 62], to: [-100, over(9), 2], lens: 42 },
    terminal: { from: [25, over(1.9), 42], to: [33, over(6), -12], lens: 46 },
    // from beside a bench within, where the girders and the doors frame the jet
    hall: { from: [-86, over(1.7), -21], to: [-42, over(4.1), 2], lens: 31 },
    // it looks at a spot on the way to the tower: what is near the camera is cut away when it looks at something far off
    tower: { from: [WATCHER[0], over(1.5), WATCHER[1]], to: [WATCHER[0] - 31, over(6.4), WATCHER[1] - 75], lens: 25 },
    above: { from: [62, 52, 128], to: [-26, 0, -2], lens: 42 },
  },
  upright: {
    door: { from: [11.6, over(1.7), 48], to: [-3, over(4.6), 17.6], lens: 35 },
    steps: { from: near(10.4, 1.8, 19.6), to: near(1.6, 3, 8.4), lens: 31 },
    lunch: { from: [14.4, over(1.9), 40.4], to: [9.4, over(1.5), 32], lens: 34 },
    arches: { from: [6, over(3), 44], to: [-60, over(8), 8], lens: 33 },
    terminal: { from: [25, over(1.9), 30], to: [31.5, over(5.4), -12], lens: 33 },
    hall: { from: [-84.5, over(1.75), -19.9], to: [-43, over(4.1), 1.6], lens: 27 },
    tower: { from: [UPRIGHT[0], over(1.3), UPRIGHT[1]], to: [UPRIGHT[0] - 19, over(6), UPRIGHT[1] - 77], lens: 21 },
    above: { from: [44, 62, 110], to: [-10, 0, 4], lens: 30 },
  },
  // the open door and its steps, the reading lamp at lunch, and the bench in the hangar
  pools: [{ at: near(4.6, 3.1, 11.4), power: 13, reach: 14 }, { at: [8.6, over(1.7), 34.4], power: 9, reach: 8 }, { at: [BENCH[0], over(1.75), BENCH[1]], power: 12, reach: 9 }],
  hand: { round: 175, up: [1, 70], away: [20, 700] },
  shadows: { middle: [-20, 0], reach: 120 },
  finishes: { ...finishes, ...wet },
}
