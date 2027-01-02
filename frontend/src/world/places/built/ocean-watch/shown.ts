import type { Eye, Shown, Three } from '../kind'
import { afloat, birds, blow, cloud, glow, hide, island, lens, paintwork, plates } from './looks'
import { along, off, SEA, TURN } from './measures'
import { sea } from './sea'
import { MeshStandardMaterial } from 'three'

/** A spot over the water; the ground that cameras count from lies under it. */
const over = (u: number, y: number, v: number): Three => [u, y + SEA, v]
/** So many metres off amidships at a true bearing, and so high. */
const from = (bearing: number, metres: number, y: number): Three => {
  const [u, v] = off(bearing, metres)
  return over(u, y, v)
}
const door: Eye = { from: from(157, 46.5, 4), to: over(-3.5, 4.9, 0), lens: 48 }

export const shown: Shown = {
  // an evening in July: the sun stands just left of the picture, and the mountain before the light
  air: { hour: 'golden', day: 196, up: 8, haze: 0.42, change: { lit: 1, fog: '#9a8fb0' } },
  turn: TURN,
  views: {
    door,
    eye: { from: over(3, 1.8, 19), to: over(-15, 3.4, 4), lens: 45 },
    deck: { from: over(along(12.6), 4.7, 5.25), to: over(-7.6, 0, 12.6), lens: 60 },
    gaze: { from: over(-5.1, 1.3, 7.7), to: over(-6.0, 0.55, 10.8), lens: 36 },
    above: { from: from(165, 48, 27), to: over(-4, 0, 14.5), lens: 46 },
    tail: { from: over(-13.5, 2, 35.5), to: over(-16.5, 3.6, 16.5), lens: 42 },
    mountain: { from: from(143, 150, 12), to: over(0, 16, 0), lens: 27 },
  },
  upright: {
    door: { from: from(154, 46, 5), to: over(-6, 4.6, 0), lens: 31 },
    eye: { from: over(2, 1.8, 18), to: over(-14, 3.6, 4), lens: 30 },
    deck: { from: over(along(12.6), 4.9, 5.5), to: over(-5.6, 0.8, 12.9), lens: 33 },
    gaze: { from: over(-5.3, 1.15, 8.2), to: over(-5.95, 0.68, 10.8), lens: 23 },
    above: { from: from(165, 46, 30), to: over(-3, 0, 14), lens: 27 },
    tail: { from: over(-13.5, 2, 35.5), to: over(-17, 4.6, 16.5), lens: 25 },
    mountain: { from: from(146, 135, 10), to: over(-1, 12, 0), lens: 19 },
  },
  // the floor lies under the water, so that this is a man's height over the swell
  hand: { round: 180, up: [2, 70], away: [37, 600], above: SEA + 1.7 },
  pools: [
    { at: over(-9, 9, 0), power: 9, reach: 26 }, { at: over(-9, 8, 8.5), power: 8, reach: 24 }, { at: over(-20, 9, 0), power: 4, reach: 18 }, { at: over(6, 12, 8), power: 4, reach: 22 },
    { at: over(-9, 8, -8), power: 5, reach: 22 }, { at: over(19, 9, 2), power: 3, reach: 18 },
  ],
  washes: [
    { low: [-5.4, 2, -5.4], high: [-3, 17, 5.4], way: [1, 0.2, 0], colour: '#fff1da', strength: 0.22, fades: 9 },
    { low: [-4, 4.5, 3], high: [15, 14, 6], way: [0, 0.3, -1], colour: '#ffe2b8', strength: 0.12, fades: 9 },
    { low: [-4, 4.5, -6], high: [15, 14, -3], way: [0, 0.3, 1], colour: '#ffe2b8', strength: 0.12, fades: 9 },
  ],
  shadows: { middle: [0, 4], reach: 46 },
  finishes: {
    paintwork, plates, island,
    glow: ({ uLit }) => glow(uLit), afloat: ({ uTime }) => afloat(uTime), hide: ({ uTime }) => hide(uTime), lens: ({ uTime }) => lens(uTime), birds: ({ uTime }) => birds(uTime), blow: ({ uTime, uLit }) => blow(uTime, uLit),
    cloud: ({ uTime, uLit }) => cloud(uTime, uLit), water: ({ uTime, uLit, uSky }) => sea(uTime, uLit, uSky), speck: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
  },
}
