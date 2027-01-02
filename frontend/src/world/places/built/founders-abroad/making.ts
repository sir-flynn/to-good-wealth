import { smooth } from '../../kit/noise'
import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { bakery } from './bakery'
import { far } from './far'
import { hall } from './hall'
import { imigongo } from './panels'
import { EDGES, HALLS, LEVELS, NORTH, SOUTH, TURN } from './measures'
import { CLEARED, neighbours } from './neighbours'
import { paint } from './paint'
import { planting, slopes } from './plants'
import { street } from './street'
import { terraces } from './terraces'
import { yard } from './yard'

/** Metres round a spot in which the land stays as low as the lowest floor there: its grid is four metres wide, and the edges of the terraces are built. */
const ROUND = 4.4
/** How far under the floors it lies. */
const UNDER = 0.14
/** The level at a spot of the school, and nothing beyond it. */
const level = (u: number, v: number) => (u < NORTH || u > SOUTH || v < EDGES.back || v > EDGES.yard ? null : v < EDGES.ab ? LEVELS.a : v < EDGES.bc ? LEVELS.b : v < EDGES.cd ? LEVELS.c : LEVELS.d)

export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-41, -37, 47, 58)) }, { ring: flat(rect(-74, -37, 78, -18)) }, ...CLEARED],
  finer: { step: 4, reach: 54 },
  ground(u, v, given, was) {
    // the yard is level out to its edges, and runs into the slope about it
    const beside = Math.max(NORTH - 2 - u, 0, u - SOUTH - 2, EDGES.bc - v, v - EDGES.yard - 1)
    const land = (y: number, a: number, b: number) => (b > EDGES.bc ? LEVELS.d + (y - LEVELS.d) * smooth(0, 9, Math.max(NORTH - 2 - a, 0, a - SOUTH - 2, EDGES.cd - b, b - EDGES.yard - 1)) : y)
    const open = beside < 12 && v > EDGES.cd ? land(given, u, v) : given
    let least = Infinity
    for (const du of [-ROUND, 0, ROUND]) for (const dv of [-ROUND, 0, ROUND]) {
      const floor = level(u + du, v + dv)
      least = Math.min(least, floor === null ? Math.min(open, was(u + du, v + dv)) : floor === LEVELS.d ? LEVELS.d : floor - UNDER)
    }
    const here = level(u, v)
    return here === null ? open : here === LEVELS.d ? (v > EDGES.cd + 1 ? LEVELS.d : Math.min(least, LEVELS.d)) : Math.min(least, here - UNDER)
  },
  look: {
    land: { base: ['#6c7f43', 0.5], road: '#5b5558', pavement: '#a98d76', kinds: { park: ['#67873c', 0.85], village: ['#a2694a', 0.4], paved: ['#b3a08c', 0.85], field: ['#7f9148', 0.4], wood: ['#35512a', 0.6] }, tufts: ['96,110,52', '150,92,62', '72,92,42', '176,120,84'] },
    trees: [{ kind: 'broad', share: 0.66 }, { kind: 'umbrella', share: 0.14, tint: [1.1, 1.05, 0.9] }, { kind: 'palm', share: 0.1, high: [6, 20] }, { kind: 'broad', share: 0.1, tint: [1.25, 1.1, 0.7] }],
    town: {
      walls: ['#d9c9a8', '#cfae7c', '#b98a64', '#e0d6c4', '#c49a78', '#a9684a', '#d2bda0'], roofs: ['#a9583f', '#97503a', '#7f8a93', '#a9583f', '#5f7d8a', '#8b6a58'], flat: '#a59a8c',
      pitched: 0.92, tiles: 'seamed', storey: 3, lamps: true, shops: 0.25, trim: '#e4dccb', most: 26,
    },
  },
  near: { x: -62, z: -60, span: 124 },
  build(work) {
    terraces(work)
    for (const each of HALLS) hall(work, each)
    imigongo(work)
    bakery(work)
    yard(work)
    street(work)
    planting(work)
    neighbours(work)
    slopes(work)
    far(work)
  },
  paint,
}
