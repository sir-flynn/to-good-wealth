import type { Eye, Shown, Three } from '../kind'
import { crew, froth, glow, hull, metal, sail, shore, sparks, spray, teak, wood } from './looks'
import { off, SEA, TURN } from './measures'
import { sea } from './sea'

/** A spot over the water; the ground that cameras count from lies under it. */
const over = (u: number, y: number, v: number): Three => [u, y + SEA, v]
/** The near boat's mast. */
const MAST = 1.4
/** So many metres off her mast at a true bearing, and so high. */
const from = (bearing: number, metres: number, y: number): Three => {
  const [u, v] = off(bearing, metres)
  return over(u + MAST, y, v)
}
const door: Eye = { from: from(252, 37, 3.2), to: over(4, 9.5, -5), lens: 41.5 }

export const shown: Shown = {
  // towards seven on an evening in January: the sun stands behind whoever arrives, a little to the right
  air: { hour: 'golden', day: 8, up: 11, haze: 0.42, change: { lit: 0.75, cloudy: 0.6, top: '#36509f', mid: '#8d8cc2', low: '#f2ab74', fog: '#a7a3ba', sun: '#ff9c56', power: 3.3 } },
  turn: TURN,
  views: {
    door,
    rail: { from: over(-7.4, 3.4, 9), to: over(6, 1.7, 0.6), lens: 60 },
    wheel: { from: over(-16.5, 5, 2.4), to: over(2, 3.6, -1.6), lens: 46 },
    quarter: { from: from(306, 40, 3.6), to: over(4.5, 9.2, -5), lens: 42 },
    lee: { from: from(163, 45, 2), to: over(3, 8.6, -9), lens: 44 },
    above: { from: from(300, 130, 90), to: over(6, 0, -8), lens: 40 },
    port: { from: from(276, 250, 7), to: over(3, 13, -6), lens: 10 },
    town: { from: from(302, 240, 8), to: over(12, 12, -6), lens: 10.5 },
  },
  upright: {
    door: { from: from(238, 39, 3), to: over(2.2, 9.4, -6), lens: 32 },
    rail: { from: over(-9.5, 3.3, 7.6), to: over(0.5, 2.6, 0.8), lens: 34 },
    lee: { from: from(160, 45, 2), to: over(3, 9, -10), lens: 32 },
  },
  hand: { round: 180, up: [-12, 70], away: [32, 500], above: SEA + 1.7 },
  shadows: { middle: [2, -7], reach: 34 },
  finishes: {
    hull: ({ uTime }) => hull(uTime), teak: ({ uTime }) => teak(uTime), wood: ({ uTime }) => wood(uTime), metal: ({ uTime }) => metal(uTime), crew: ({ uTime }) => crew(uTime), sail: ({ uTime }) => sail(uTime),
    glow: ({ uTime, uLit }) => glow(uTime, uLit), froth: ({ uTime }) => froth(uTime), spray: ({ uTime, uLit }) => spray(uTime, uLit), shore, sparks: ({ uLit }) => sparks(uLit),
    water: ({ uTime, uLit, uSky }) => sea(uTime, uLit, uSky),
  },
}
