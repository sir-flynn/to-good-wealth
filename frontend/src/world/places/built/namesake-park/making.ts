import { smooth } from '../../kit/noise'
import { rect, flat } from '../curves'
import type { Made } from '../kind'
import { bandstand } from './bandstand'
import { furniture, SEATS } from './furniture'
import { garden, paintGarden } from './garden'
import { gate } from './gate'
import { apart, EAST, NORTH, RAILWAY, SOUTH, TURN, WEST } from './measures'
import { people } from './people'
import { KNOWN, skyline } from './skyline'
import { street } from './street'
import { swings } from './swings'
import { BUILT, town } from './town'
import { wall } from './wall'

const { line: LINE, half: HALF, level: LEVEL } = RAILWAY

/** The park where a goods shed stood: gate, bandstand, swings, young trees and one old wall, among railway, tenements and tombs. */
export const made: Made = {
  turn: TURN,
  clears: [
    { ring: flat(rect(WEST - 12, NORTH - 20, EAST + 14, 106)) }, { ring: flat(rect(-152, SOUTH, 64, 106)) },
    { ring: [...LINE.flatMap(([u, v]) => [u - HALF - 4, v]), ...LINE.toReversed().flatMap(([u, v]) => [u + HALF + 4, v])] },
    ...BUILT.map((each) => ({ ...each, of: ['houses', 'trees'] as const })), ...KNOWN.map((each) => ({ ...each, of: ['houses', 'trees'] as const })),
  ],
  /** Park and street lie level. The railway runs on a bank a little higher. */
  ground(u, v, given, was) {
    const level = was(0, 0)
    const out = Math.hypot(Math.max(WEST - 12 - u, 0, u - EAST - 50), Math.max(NORTH - 24 - v, 0, v - 108))
    let y = level + (given - level) * smooth(0, 34, out)
    const rail = Math.min(...LINE.slice(1).map((b, i) => apart(LINE[i], b, u, v)))
    if (rail < HALF + 16) y += (level + LEVEL - 0.5 - y) * smooth(HALF + 15, HALF + 3, rail)
    // the lawn is not quite flat: it swells a little where no path runs
    if (u > WEST && u < EAST && v > NORTH && v < SOUTH) y += 0.55 * Math.exp(-(((u - 25) / 11) ** 2 + ((v - 27) / 11) ** 2)) + 0.5 * Math.exp(-(((u + 24) / 7) ** 2 + ((v + 2) / 12) ** 2))
    return y
  },
  look: {
    land: { base: ['#66684e', 0.5], road: '#5c5958', pavement: '#a59d92', kinds: { park: ['#5f7a42', 0.85], paved: ['#9d958a', 0.9], parking: ['#6b6866', 0.9], railway: ['#776b5f', 0.9] } },
    trees: [{ kind: 'broad', share: 0.66 }, { kind: 'birch', share: 0.2, high: [0, 14] }, { kind: 'broad', share: 0.14, tint: [1.25, 1.2, 0.75] }],
    town: {
      tiles: 'slate', storey: 3.4, trim: '#cfc3ab', shops: 0.2, walls: ['#bfa580', '#a9684e', '#c8b08a', '#b49770', '#9a5f48', '#a89c8a'], roofs: ['#565b62', '#5f646a', '#4f545c'], flat: '#7d7b76', pitched: 0.85, chimneys: true, lamps: true,
    },
  },
  near: { x: -84, z: -84, span: 168 },
  build(work) {
    gate(work)
    bandstand(work)
    swings(work)
    wall(work)
    furniture(work)
    garden(work)
    people(work, SEATS)
    street(work)
    town(work)
    skyline(work)
  },
  paint: paintGarden,
}
