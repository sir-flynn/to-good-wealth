import type { Shown } from '../kind'
import { afterglow, burning, carpet, clad, clear, film, flashes, glare, glints, guests, pooled, rooms, sand, shade, slatted, stones } from './glow'
import { FLASHES, TURN, VIEWS } from './measures'

export const shown: Shown = {
  turn: TURN,
  // A quarter past nine in the middle of May: the sun has gone behind the hills in the north-west, where a finish of our own paints what is left
  // of it. What stands in for the sun is the light of all the lamps in the square, from high up before the steps, so that people throw
  // shadows; its colour is as dark as it is strong, for the sky shows the same colour about it.
  air: {
    hour: 'blue', day: 135, haze: 0.9,
    change: { from: [0.83, 0.95, -0.04], top: '#0e1a40', mid: '#2b3c6e', low: '#a8746a', cloud: '#55587c', cloudy: 0.56, sun: '#22242a', power: 10, sky: 0.44, ground: '#241f2e', fog: '#3d4472', exposure: 1.62, window: '#3d4a86', grey: 0.3, pale: 0.22 },
  },
  views: VIEWS,
  upright: {
    door: { from: [-0.8, 2.4, 41], to: [0.2, 7.8, 0], lens: 25 }, top: { from: [-0.6, 5.5, -1.6], to: [5, 1.9, 30], lens: 26 },
    garden: { from: [-27, 2.6, 46], to: [3, 6.2, 0], lens: 24 }, sea: { from: [-7, 3.4, -137], to: [168, 9, -470], lens: 27 },
    beach: { from: [-170, 15, 62], to: [-26, 6, -4], lens: 21 },
  },
  water: { colour: '#7583ad', metal: 0.85, rough: 0.24, waves: 1.3 },
  hand: { round: 92, up: [-9, 70], away: [22, 500] },
  // the film lamps are in the finishes; these are the warm ones: over the press, before the doors, by the chairs and among the palms
  pools: [
    { at: [0, 8.5, 27], power: 6, reach: 24 }, { at: [0, 7.2, -4.4], power: 2.6, reach: 13 }, { at: [-31, 3.4, 44.5], power: 2.6, reach: 15 }, { at: [-30, 1.6, 14.5], power: 3, reach: 13 }, { at: [20, 4, -3], power: 2, reach: 14 }, { at: [26.5, 1.6, 17], power: 3, reach: 13 },
  ],
  washes: [
    // the lamps of the quay on the boats, and on the old town over them
    { low: [-60, -13, -700], high: [470, 85, -108], way: [0.45, 0.25, -0.87], colour: '#ffc48c', strength: 0.8, fades: 200 },
    { low: [-14, 3, -8], high: [14, 9, 1.4], way: [0, 1, -0.2], colour: '#ffcf96', strength: 0.3, fades: 30 },
    // the old town again: what the map has stands in the map's own axes, and so does this, where nothing of ours is
    { low: [-800, -13, -160], high: [-400, 90, 250], way: [-0.92, 0.3, 0.05], colour: '#ffbf85', strength: 0.24, fades: 200 },
    { low: [-25, 0, 34], high: [124, 40, 142], way: [0.6, 0.2, 0.8], colour: '#ffe9cc', strength: 0.34, fades: 24 },
  ],
  shadows: { middle: [0, 30], reach: 110 },
  finishes: {
    rooms: ({ uLit }) => rooms(uLit), clad: ({ uLit }) => clad(uLit), slatted: ({ uLit }) => slatted(uLit), carpet: ({ uLit }) => carpet(uLit), stones: ({ uLit }) => stones(uLit), guests: ({ uLit }) => guests(uLit), film: ({ uLit }) => film(uLit), burning: ({ uLit }) => burning(uLit),
    sand: ({ uTime, uLit }) => sand(uTime, uLit), glassroof: clear, flashes: ({ uTime, uLit }) => flashes(uTime, uLit, FLASHES), glare: ({ uLit }) => glare(uLit), shade, pooled: ({ uLit }) => pooled(uLit), glints: ({ uTime, uLit }) => glints(uTime, uLit), afterglow: ({ uLit }) => afterglow(uLit),
  },
}
