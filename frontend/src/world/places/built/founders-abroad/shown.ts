import { MeshStandardMaterial } from 'three'
import type { Shown } from '../kind'
import { finishes } from './finishes'
import { ARRIVAL, LEVELS, TURN } from './measures'

export const shown: Shown = {
  turn: TURN,
  // an afternoon in June, in the dry season: the sun is low in the west-north-west, full on every front
  air: {
    hour: 'golden', day: 172, up: 10.5, haze: 7,
    change: { top: '#4f74a8', mid: '#a7a9c0', low: '#f2b67e', cloud: '#f6d6b4', cloudy: 0.5, sun: '#ffc07a', power: 3.9, sky: 0.8, ground: '#6b5240', fog: '#b9a3ac', lit: 1, exposure: 1.14, window: '#c9b6b0', grey: 0.4, pale: 0.6 },
  },
  views: {
    door: { from: [ARRIVAL[0], 10.8, ARRIVAL[1]], to: [16.3, 7.5, 25.6], lens: 47 },
    lesson: { from: [21.5, 2, 29.5], to: [8.5, 2.2, 25], lens: 50 },
    bakery: { from: [29.2, 4.1, 23.2], to: [28.9, 1.4, 13], lens: 42 },
    hills: { from: [-3, 9, -21], to: [3, -2, 60], lens: 48 },
    yard: { from: [-7.5, 2.1, 30], to: [12, 4.2, 20], lens: 50 },
    street: { from: [33, 3.2, -31], to: [-6, 3.4, -20], lens: 42 },
    above: { from: [66, 46, 84], to: [0, 0, -4], lens: 42 },
  },
  upright: {
    door: { from: [27, 9.2, 46], to: [14.6, 3.6, 19.6], lens: 30 },
    lesson: { from: [18.6, 2, 28.6], to: [9.6, 1.3, 25.4], lens: 30 },
    bakery: { from: [29.2, 3.5, 20.2], to: [28.7, 0.9, 13], lens: 32 },
    yard: { from: [-7, 2, 28.8], to: [4, 2.6, 21], lens: 30 },
    street: { from: [37, 2.8, -24.4], to: [-6, 3.6, -22], lens: 26 },
  },
  hand: { round: 175, up: [2, 70], away: [28, 700] },
  pools: [
    { at: [13.6, 2.9 + LEVELS.c + 2.4, 18.6], power: 5, reach: 15 }, { at: [28.6, 2.7, 17.2], power: 1.7, reach: 10 }, { at: [-13.6, 3, 5], power: 5, reach: 15 }, { at: [13.6, 3, -7.6], power: 5, reach: 15 },
    { at: [5.2, 3.2, 31.6], power: 3, reach: 11 }, { at: [0, 3, 24], power: 4, reach: 12 },
  ],
  shadows: { middle: [2, 4], reach: 92 },
  town: { trim: '#e4dccb', shops: 0.25 },
  finishes: { ...finishes, farWall: () => new MeshStandardMaterial({ roughness: 0.9 }), farRoof: () => new MeshStandardMaterial({ roughness: 0.7 }) },
}
