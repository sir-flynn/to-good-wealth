import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { offset } from '../../kit/building/Kit'
import { inside } from '../../plain/level'
import { gardens, paintGrounds } from './garden'
import { BEACH, BLOCK, harbour, HARBOUR, QUAY, QUAYS, road, sandAt, SEA, SECOND, TURN, UNDER } from './measures'
import { palais } from './palais'
import { neighbours } from './neighbours'
import { shore } from './shore'
import { square } from './square'
import { smooth } from '../../kit/noise'

/** From the beach to the back of the houses over the road, and the block of the Palais with a margin. */
const OURS = [[road(112, -66), road(112, 126), road(-98, 126), road(-98, -66)], offset(BLOCK, 9)]
const BASIN = flat([...QUAYS.toReversed(), harbour(0, 0), harbour(HARBOUR.long, 0), harbour(HARBOUR.long, HARBOUR.wide)])

const STONES = flat([harbour(0, 0), ...QUAYS, ...UNDER])

/** The Palais des Festivals on an evening of the festival, from the foot of its red steps. */
export const made: Made = {
  turn: TURN,
  clears: [...OURS.map((ring) => ({ ring: flat(ring) })), { ring: flat(rect(SECOND.u0 - 8, SECOND.v0 - 8, SECOND.u1 + 6, SECOND.v1 + 6)) }, { ring: BASIN }],
  finer: { step: 4.5, reach: 99 },
  /** The square, the gardens and the road are as good as level. */
  ground(u, v, given) {
    if (u < SECOND.u0 - 10 && u > SECOND.u0 - 70 && v < 6 && v > SECOND.v0 - 60 && given < 0) return Math.min(given, SEA - 3) // no bank before the quays
    if (v < SECOND.v0 - 12 && v > SECOND.v0 - 60 && u < SECOND.u1 && u > SECOND.u0 - 70 && given < 0) return Math.min(given, SEA - 3)
    if (inside(BASIN, u, v)) return Math.min(given, SEA - 3)
    if (inside(STONES, u, v)) return QUAY - 0.1
    const [s, t] = [-0.682 * u + 0.731 * (v - 7), 0.731 * u + 0.682 * (v - 7)]
    if (t < BEACH.top + 9 && v > SECOND.v1 + 2 && s > 0 && s < BEACH.end) { // sand that runs down into the water, and into the land's own at its far end
      const own = sandAt(Math.min(t, BEACH.top), s) - 0.7 // under the sheet of sand that we lay there, and under the stones behind its wall
      return given + (own - given) * (1 - smooth(BEACH.end - 50, BEACH.end, s))
    }
    if (v > SECOND.v1 - 8 && v <= SECOND.v1 + 4 && u < SECOND.u1 - 4 && u > SECOND.u0 - 12) return Math.min(given, SEA - 3) // nothing comes through the wall of the quay
    const west = 0.469 * u - 0.883 * (v - 7)
    return given * smooth(0, 24, Math.max(t - 104, s - 112, -98 - s, west - 112, -46 - t))
  },
  look: {
    town: { walls: ['#e6dcc6', '#e0cfae', '#ded6c8', '#d9bd96', '#ead9ba', '#dcae8c'], roofs: ['#a8694a', '#b27553', '#9a5f45'], pitched: 0.55, tiles: 'pantile', storey: 3.2, flat: '#b8a88e', attics: true, lamps: true, shops: 0.5, trim: '#efe6d4', shutters: { colour: '#7d8f8c', share: 0.5 } },
    land: { base: ['#8d8a66', 0.45], road: '#4d4b4c', pavement: '#b9ad97', kinds: { park: ['#6f8f4a', 0.85], paved: ['#c4b598', 0.9], beach: ['#e3d3a8', 0.95] } },
    trees: [{ kind: 'umbrella', share: 0.4, high: [6, 20] }, { kind: 'palm', share: 0.12 }, { kind: 'cypress', share: 0.14 }, { kind: 'olive', share: 0.14, high: [0, 8] }, { kind: 'broad', share: 0.2, tint: [0.8, 0.9, 0.7] }],
  },
  near: { x: -130, z: -150, span: 270 },
  build(work) {
    palais(work)
    square(work)
    gardens(work)
    neighbours(work)
    shore(work)
  },
  paint: paintGrounds,
}
