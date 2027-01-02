import type { Shown } from '../kind'
import { ARRIVAL, TURN } from './measures'
import { carved, cliff, dark, dust, sand, soft, tooled } from './stone'

export const shown: Shown = {
  turn: TURN,
  // half past nine on a morning in April: the sun comes over the cliffs behind the left shoulder, and the front has it for an hour or two
  air: {
    hour: 'golden', day: 105, morning: true, up: 45, haze: 0.6,
    change: { top: '#3c74b4', mid: '#78a6d3', low: '#c3d3df', cloud: '#ffffff', cloudy: 0.95, sun: '#ffe9d2', power: 4.9, sky: 0.72, ground: '#b57f68', fog: '#d8bda8', lit: 0, exposure: 1.12, window: '#8fb0cc', grey: 0.85, pale: 0.97 },
  },
  views: {
    door: ARRIVAL,
    steps: { from: [-5, 1.6, 14], to: [0, 19, 0], lens: 62 },
    plaza: { from: [19, 1.7, 38], to: [-3.5, 14, 0], lens: 56 },
    above: { from: [21, 47, 43], to: [0.5, 17.5, 0], lens: 52 },
    siq: { from: [-3, 1.7, 12], to: [3, 9, 48], lens: 50 },
    outer: { from: [14, 1.7, 22], to: [60, 8, 24], lens: 46 },
  },
  upright: {
    // from within the gorge, whose walls are a curtain on either side
    door: { from: [3.1, 1.6, 53.4], to: [0.8, 15.5, 8], lens: 31 },
    plaza: { from: [9.5, 1.7, 34], to: [-2.5, 15, 0], lens: 33 },
    steps: { from: [-4, 1.6, 15], to: [0, 17, 0], lens: 36 },
    above: { from: [17, 44, 42], to: [0, 18, 0], lens: 31 },
    siq: { from: [-1.4, 1.7, 19.5], to: [4.2, 9.5, 48], lens: 33 },
    outer: { from: [15.5, 1.7, 22.5], to: [60, 8, 28], lens: 27 },
  },
  hand: { round: 45, up: [-24, 62], away: [15, 45], above: 1.5, reach: 26 },
  shadows: { middle: [0, 16], reach: 72 },
  finishes: { cliff, carved, tooled, dark, sand, soft, dust: ({ uTime }) => dust(uTime) },
}
