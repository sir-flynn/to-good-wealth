import type { Given } from '../../kit/finishes'
import { under } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import { granite, growth, inside, lit, sand } from './finishes'
import { mirror, type Sharp, type Side } from './glass'
import { BACK, FRONT, RIGHT, TURN } from './measures'

const [BEFORE, BEHIND, END]: Side[] = [{ at: [0, 0, FRONT], way: [0, 0, 1] }, { at: [0, 0, BACK], way: [0, 0, -1] }, { at: [RIGHT, 0, 0], way: [1, 0, 0] }]

const WALLS = { Front: BEFORE, Back: BEHIND, End: END }
/** How sharp they are at each level: see `glassFor` in house.ts. The house is a long low line, so their pictures are wide and low as well. */
const SHARP: Record<string, Sharp> = { Full: { each: 1.25, wide: 2048, high: 576, samples: 4 }, Half: { each: 0.75, wide: 1536, high: 368, samples: 2 }, Small: { each: 0.8, wide: 1024, high: 400, samples: 2 } }

export const shown: Shown = {
  turn: TURN,
  // a morning in spring: the sun has just come over the ranges, behind whoever arrives, and stands in the glass
  air: { hour: 'golden', day: 87, morning: true, up: 3.7, haze: 2, change: { top: '#2f5fa8', pale: 0.3, mid: '#9fabd6', low: '#f0b490', cloud: '#f8d0b0', cloudy: 0.55, sun: '#ffb878', power: 5.2, sky: 0.86, ground: '#77604e', fog: '#b9a6b8', lit: 0.9, exposure: 1.24 } },
  views: {
    door: { from: [-6.5, 2.1, 43.5], to: [0.4, 3.4, 0], lens: 36 },
    room: { from: [-8.3, 3.1, 13.4], to: [-3.9, 1.9, 0], lens: 44 },
    under: { from: [22.5, 1.5, 12.5], to: [12, 3.4, -1], lens: 54 },
    along: { from: [-20, 1.7, 5.2], to: [0, 2.2, 4.2], lens: 55 },
    back: { from: [6, 1.8, -16], to: [1.2, 2.3, -3], lens: 54 },
    above: { from: [-60, 52, 84], to: [1, 0, -2], lens: 38 },
  },
  upright: {
    door: { from: [-0.9, 1.9, 26.8], to: [-0.4, 4.7, 2], lens: 34 },
  },
  hand: { round: 175, up: [1, 70], away: [35, 400], above: 1.6, reach: 60 },
  pools: [{ at: [-4.4, 3, 1.2], power: 2.2, reach: 11 }, { at: [-18, 2.6, 0.5], power: 1.2, reach: 8 }, { at: [12, 2.2, 0], power: 0.5, reach: 7 }],
  shadows: { middle: [-1, 6], reach: 74 },
  finishes: {
    granite, growth, inside, lit, sand: () => under(sand()),
    ...Object.fromEntries(Object.entries(WALLS).flatMap(([wall, side]) => Object.entries(SHARP).map(([level, sharp]) => [`mirror${wall}${level}`, ({ keep }: Given) => mirror(`mirror ${wall} ${level}`, side, sharp, keep)]))),
  },
}
