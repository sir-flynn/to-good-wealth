import { chance } from '../../kit/random'
import { flat, rect } from '../curves'
import type { Country } from '../kind'
import { REACH } from './measures'

const random = chance(1898)
const CLEAR = REACH * 1.32

/** The roofs of a town of four and five storeys, block after block, on land that rises gently to the north. Nobody's streets in particular. */
const houses = Array.from({ length: 26 * 26 }, (_, i) => [i % 26 - 12.5, Math.floor(i / 26) - 12.5].map((each) => each * 46)).flatMap(([x, z]) => (Math.max(Math.abs(x), Math.abs(z)) < CLEAR + 12 ? [] : [0, 1].map((half) => (
  [x + (half - 0.5) * 17 + random() * 2, z + random() * 4, 15 + random() * 2, 26 + random() * 8, 13 + random() * 9] as const
))))

export const country: Country = {
  height: (x, z) => -z / 130 + Math.sin(x / 210) * 0.8,
  houses,
  // the planes of a great square to the west
  trees: Array.from({ length: 46 }, () => [-330 + random() * 110, 60 + random() * 110, 18 + random() * 6, 6 + random() * 2] as const),
  streets: [-322, -230, 230, 322].flatMap((at) => [[9, at, -560, at, 560], [9, -560, at, 560, at]]),
  areas: { park: [rect(-336, 54, -214, 176)].map(flat), paved: [rect(-600, -600, 600, 600)].map(flat) },
  colour: '#7c776a',
}
