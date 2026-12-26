import { Color, Vector3 } from 'three'

/** Colours and light at one time of day. Everything between two entries is a straight blend. */
export interface DayKey {
  t: number
  zenith: Color
  middle: Color
  horizon: Color
  glow: Color
  glowAmount: number
  deep: Color
  distance: Color
  ridgeNear: Color
  ridgeFar: Color
  ridgeFoot: Color
  stars: number
  key: Color
  keyPower: number
  keyFrom: Vector3
  fill: Color
  fillPower: number
  ambient: number
}

type Row = [
  t: number, sky: [zenith: string, middle: string, horizon: string, glow: string], glowAmount: number,
  water: [deep: string, distance: string], ridges: [near: string, far: string, foot: string], stars: number,
  key: [colour: string, power: number, from: [number, number, number]], fill: [colour: string, power: number], ambient: number,
]

const ROWS: Row[] = [
  [0.0, ['#2b2350', '#4c3f74', '#80628f', '#d99a9c'], 0.45, ['#241c3d', '#6d5480'], ['#2c2149', '#5a4675', '#786092'], 0.35,
    ['#b9b0ea', 1.9, [6, 11, -8]], ['#a79bd2', 1.2], 0.62],
  [0.07, ['#5b5590', '#94799f', '#d79ca4', '#ffc095'], 0.9, ['#33284e', '#a07a95'], ['#4a3763', '#8d6a92', '#b98ca4'], 0,
    ['#ffc9a8', 2.6, [11, 10, -4]], ['#bda6d6', 1.2], 0.56],
  [0.17, ['#7078bd', '#ab98cf', '#eab4b8', '#ffd2a0'], 0.7, ['#46406b', '#b398b2'], ['#6c5685', '#a88bb0', '#cfafbf'], 0,
    ['#ffe6cc', 3.2, [8, 12, -6]], ['#c6bce2', 1.1], 0.54],
  [0.29, ['#667fce', '#a3a4dd', '#e3bdd2', '#ffdcc0'], 0.4, ['#4a4a7c', '#b2a8c6'], ['#77658f', '#ad99bd', '#d2bfd0'], 0,
    ['#fff3e4', 3.5, [1, 15, -7]], ['#c9c8ea', 1.1], 0.52],
  [0.41, ['#6f72b8', '#b295c6', '#eeb4a4', '#ffcb88'], 0.8, ['#443a69', '#b4929f'], ['#694f7d', '#a883a4', '#d0a4af'], 0,
    ['#ffdcae', 3.4, [-7, 11, -8]], ['#c5b2dc', 1.1], 0.53],
  [0.52, ['#574a86', '#9a6d95', '#e3927f', '#ffb06b'], 1, ['#33214d', '#a4707f'], ['#4d3163', '#91597f', '#bd7f8c'], 0,
    ['#ffb58c', 3.3, [-9, 9.5, -10]], ['#c0a2d0', 1.1], 0.54],
  [0.6, ['#38244d', '#633e6c', '#a26b97', '#fdaa9e'], 0.75, ['#301d3a', '#86597f'], ['#372350', '#6f4674', '#93608a'], 0,
    ['#e9b6d0', 3, [-9, 11, -10]], ['#bba0cc', 1.1], 0.5],
  [0.69, ['#38244d', '#633e6c', '#a26b97', '#fdaa9e'], 0.75, ['#301d3a', '#86597f'], ['#372350', '#6f4674', '#93608a'], 0.05,
    ['#e9b6d0', 3, [-9, 11, -10]], ['#bba0cc', 1.1], 0.5],
  [0.78, ['#241a45', '#443266', '#6f5088', '#a8749a'], 0.5, ['#231736', '#5b4474'], ['#2b1c48', '#54396b', '#6d5080'], 0.6,
    ['#c3aee4', 2.2, [-2, 13, -9]], ['#a997d2', 1.2], 0.62],
  [0.88, ['#1f1a44', '#3a3165', '#5d4e86', '#8071a6'], 0.35, ['#1f1838', '#4e4272'], ['#251c46', '#4a3a6c', '#605085'], 1,
    ['#b4b2f0', 2.1, [6, 12, -8]], ['#a49bd6', 1.25], 0.68],
]

export const DAY_KEYS: DayKey[] = ROWS.map(([t, sky, glowAmount, water, ridges, stars, key, fill, ambient]) => ({
  t,
  zenith: new Color(sky[0]), middle: new Color(sky[1]), horizon: new Color(sky[2]), glow: new Color(sky[3]), glowAmount,
  deep: new Color(water[0]), distance: new Color(water[1]),
  ridgeNear: new Color(ridges[0]), ridgeFar: new Color(ridges[1]), ridgeFoot: new Color(ridges[2]), stars,
  key: new Color(key[0]), keyPower: key[1], keyFrom: new Vector3(...key[2]).normalize(),
  fill: new Color(fill[0]), fillPower: fill[1], ambient,
}))
