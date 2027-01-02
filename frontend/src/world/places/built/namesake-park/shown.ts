import type { Shown } from '../kind'
import { own } from './finishes'
import { BAND, GATE, TURN } from './measures'

const [BU, BV] = BAND.at

export const shown: Shown = {
  // the first of May, with the cherries out: the sun is low on the left and behind whoever comes in, and the lamps have just been lit
  air: { hour: 'golden', day: 121, up: 12, haze: 1.3 },
  turn: TURN,
  views: {
    door: { from: [0.1, 3.5, 77], to: [0.8, 4.6, 30], lens: 39 },
    swings: { from: [-5.6, 1.6, 34.5], to: [-18, 2.5, 31], lens: 44 },
    bandstand: { from: [-1.5, 1.7, 23.5], to: [BU + 0.6, 4, BV], lens: 46 },
    wall: { from: [7, 2, -34], to: [-6, 5.6, -60], lens: 50 },
    window: { from: [-18.6, 7.9, -64], to: [-8, 1.2, -12], lens: 50 },
    above: { from: [-62, 52, 128], to: [20, 2, -24], lens: 42 },
  },
  upright: {
    door: { from: [0.35, 2.1, 70], to: [1.9, 7, 30], lens: 35 },
    swings: { from: [-8.6, 1.6, 35.5], to: [-18.2, 3, 31.5], lens: 32 },
    bandstand: { from: [3.4, 1.7, 21], to: [BU, 4.9, BV], lens: 31 },
    wall: { from: [-6, 1.8, -37], to: [-12, 6.6, -60], lens: 30 },
    window: { from: [-18.4, 7.8, -62.9], to: [-16.6, 7, -55], lens: 34 },
    above: { from: [-30, 44, 100], to: [6, 0, 4], lens: 28 },
  },
  hand: { round: 175, up: [1, 62], away: [14, 420] },
  pools: [
    { at: [BU, BAND.floor + 3.6, BV], power: 9, reach: 17 }, { at: [0, 4.6, GATE.line + 0.9], power: 5, reach: 13 },
    { at: [-9, 1, -57.6], power: 6, reach: 15 }, { at: [3, 1, -57.6], power: 5, reach: 13 }, { at: [-15, 3.6, 38], power: 3, reach: 12 }, { at: [0.5, 3.6, 40], power: 3, reach: 12 },
  ],
  washes: [
    { low: [-22, -0.4, -60.9], high: [22, 13, -59.9], way: [0, 0.35, 1], colour: '#ffb873', strength: 1, fades: 5 },
    { low: [-22, -0.4, -62.4], high: [22, 13, -61], way: [0, 0.35, -1], colour: '#ffb873', strength: 0.6, fades: 5 },
    { low: [-10, -12, -690], high: [110, 76, -560], way: [-0.2, 0.3, 1], colour: '#cfe6c4', strength: 0.16, fades: 50 },
    { low: [-5, -0.3, 62], high: [5, 7, 65], way: [0, 0.2, 1], colour: '#ffcb8a', strength: 0.07, fades: 7 },
  ],
  shadows: { middle: [0, 6], reach: 92 },
  finishes: own,
}
