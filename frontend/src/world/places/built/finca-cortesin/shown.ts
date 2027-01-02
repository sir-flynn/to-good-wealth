import type { Shown } from '../kind'
import { caballete, casements, faraway, limewash, louvres, maquis, sand, sierra, stillPool, streak, tejas, track, turf } from './finishes'
import { ARRIVAL, TURN } from './measures'

export const shown: Shown = {
  // a little after sunrise at midsummer: the sun stands low in the north-east, so that it strikes the front with the arches from the side,
  // and every balcony, palm and cypress throws a long shadow
  air: {
    hour: 'golden', day: 172, morning: true, up: 10, haze: 1,
    change: {
      top: '#2361ad', mid: '#78b2de', low: '#ffc77c', cloud: '#ffe6c4', cloudy: 0.5, sun: '#ffb268', power: 5.5, sky: 0.72, ground: '#8f7a58', fog: '#b4bfd2',
      lit: 0.5, exposure: 1.13, window: '#a3bfdc', grey: 0.25, pale: 0.4,
    },
  },
  turn: TURN,
  // the ground under the courts and the terrace lies 45 cm below their floors: heights there are so much more
  views: {
    door: ARRIVAL,
    court: { from: [-6.6, 2.1, 11], to: [-0.4, 2.9, -2], lens: 56 },
    south: { from: [46, 5.2, 150], to: [3, 5.4, 88], lens: 42 },
    golf: { from: [163, 2.4, -50], to: [60, 9, -12], lens: 26 },
    front: { from: [78, 3.4, 12], to: [40, 8.95, 1], lens: 44 },
    table: { from: [51.6, 1.75, 42], to: [50, 2.5, 22], lens: 48 },
    above: { from: [140, 74, 120], to: [20, 2, 0], lens: 40 },
  },
  upright: {
    door: { from: [70.6, 4.2, 51], to: [54.4, 5.4, -3], lens: 32 },
    front: { from: [72.6, 3.4, 3.2], to: [40, 9.05, 3], lens: 40 },
    south: { from: [30, 4.4, 141], to: [6, 8, 92], lens: 29 },
    golf: { from: [126, 2.1, -54], to: [56, 11.5, -6], lens: 25 },
    table: { from: [51.2, 1.75, 40], to: [50, 2.7, 22], lens: 42 },
    court: { from: [-6.5, 2.1, 11], to: [-3.6, 2.85, -2], lens: 48 },
  },
  hand: { round: 100, up: [3, 70], away: [26, 500] },
  pools: [{ at: [34.6, 3.45, 3], power: 9, reach: 17 }, { at: [-8.9, 3.35, -2], power: 7, reach: 16 }],
  mirror: [66, 0.18, 0],
  shadows: { middle: [44, 8], reach: 130 },
  town: { trim: '#3b4650' },
  // the sea far off, and at Ultra the pool as well, which has its mirror: still, and tiled all but black
  water: { colour: '#14323a', metal: 0.1, rough: 0.14, waves: 0.22 },
  finishes: { tejas, caballete, limewash, louvres, streak, window: casements, stillPool, sierra, maquis, faraway, track, turf, sand },
}
