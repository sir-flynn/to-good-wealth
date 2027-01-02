import { MeshStandardMaterial } from 'three'
import type { Shown } from '../kind'
import { starsAndStripes } from './flag'
import { fanlight } from './glow'
import { ARRIVAL, GRASS } from './measures'

/** From a height of the house to one above the grass before it. */
const over = (y: number) => y - GRASS

export const shown: Shown = {
  // an evening in November: the sun goes down behind the trees in the south-west and still catches the south front
  air: { hour: 'dusk', day: 314, haze: 2.1 },
  views: {
    door: ARRIVAL,
    lawn: { from: [15, 4, 104], to: [0, over(8.6), 14], lens: 34 },
    pool: { from: [18, 5, 190], to: [0, 0.4, 168], lens: 40 },
    porch: { from: [13, 1.8, 36], to: [0, over(7.4), 14], lens: 46 },
    north: { from: [-24, 2.4, -92], to: [0, over(6), -22], lens: 38 },
    avenue: { from: [-6, 1.75, -118.5], to: [0.6, over(5.6), -22], lens: 35 },
    above: { from: [110, 90, 190], to: [-6, 0, 30], lens: 40 },
    mall: { from: [-34, 46, -66], to: [70, 10, 500], lens: 46 },
  },
  upright: {
    door: { from: [-2, 3.3, 175.7], to: [-0.4, over(6.3), 14], lens: 18.4 },
    lawn: { from: [11, 1.9, 62], to: [0, over(12), 14], lens: 26 },
    pool: { from: [17, 4, 186], to: [0, 2.4, 168], lens: 33 },
    north: { from: [-9.5, 1.9, -85], to: [0, over(7), -22], lens: 23 },
    avenue: { from: [-7.5, 1.75, -109.5], to: [0, over(7), -22], lens: 25 },
    mall: { from: [-16, 40, -74], to: [64, 2, 420], lens: 30 },
  },
  // on either side lie the bare roof of a wing and then that of a great office
  hand: { round: 175, up: [1, 70], away: [22, 700], sides: [{ round: 90, wide: 44, away: 92 }, { round: -90, wide: 44, away: 92 }] },
  pools: [
    // in the grass before the porch, so that its columns are lit and the wall behind them lies in their shade
    { at: [-7.5, over(0.1), 24.5], power: 7, reach: 24 }, { at: [7.5, over(0.1), 24.5], power: 7, reach: 24 }, { at: [0, over(8), -25.5], power: 7, reach: 20 }, { at: [3.4, over(5.2), 13.2], power: 1.3, reach: 9 },
    { at: [-46, 3.4, 18], power: 10, reach: 24 }, { at: [44, 3.4, 17], power: 10, reach: 24 },
  ],
  washes: [
    { low: [-27, GRASS - 1, 4], high: [27, 24, 20], way: [0, 0.3, -1], colour: '#ffe0b4', strength: 0.2, fades: 26 },
    { low: [-27, 0, -34], high: [27, 24, -14], way: [0, 0.3, 1], colour: '#ffe0b4', strength: 0.2, fades: 26 },
    { low: [-111, -4, 3], high: [-26, 9, 38], way: [0, 0.3, -1], colour: '#ffd9a8', strength: 0.16, fades: 12 },
    { low: [26, -4, 3], high: [88, 11, 20], way: [0, 0.3, -1], colour: '#ffd9a8', strength: 0.16, fades: 12 },
  ],
  // the river and the basin hold the colour of the sky
  water: { colour: '#857f92', metal: 0.96, rough: 0.2, waves: 0.7 },
  mirror: [0.5, 0.24, 170],
  shadows: { middle: [0, 55], reach: 150 },
  finishes: { starsAndStripes: ({ uTime }) => starsAndStripes(uTime), fanlight: ({ uLit }) => fanlight(uLit), pillar: () => new MeshStandardMaterial({ color: '#cbc7bc', roughness: 0.85 }), speck: () => new MeshStandardMaterial({ roughness: 0.7 }) },
}
