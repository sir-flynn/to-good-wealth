import { smooth } from '../../kit/noise'
import { flat, oval, rect } from '../curves'
import type { Made } from '../kind'
import { hillFarm, mountain, overSea, slopes } from './far'
import { garden } from './garden'
import { golf } from './golf'
import { house } from './house'
import { LOW_POOL, NORTH, POOL, POOL_HOUSE, POOLSIDE, SOUTH, SOUTH_POOL, TABLE, TERRACE, TERRACE_EDGE, TURN, WEST } from './measures'
import { paint } from './paint'
import { laidTable, pools, terrace } from './pool'
import { longHouse, longWing, poolHouse } from './wings'

const apart = (u: number, v: number, u0: number, v0: number, u1: number, v1: number) => Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - v, 0, v - v1))

/** How the grounds fall: to the pool and the course in the east, and in terraces to the south. */
function laid(u: number, v: number) {
  const east = 4.25 * smooth(40.5, 54, u) + 2.4 * smooth(100, 190, u)
  const south = 3.7 * smooth(29, 50, v) + 3.3 * smooth(76, 103, v) + 2 * smooth(126, 165, v)
  let y = 0.6 * smooth(-40, -90, v) * (1 - smooth(40, 90, u)) - (east ** 3 + south ** 3) ** (1 / 3)
  for (const [box, level, fade] of [
    [[WEST + 1.5, NORTH + 1.5, TERRACE_EDGE - 2, SOUTH + 2], TERRACE - 0.45, 3], // under floors, which lie a hand above nought
    [[POOL.u[0] - 5, POOL_HOUSE.v[0] - 1, POOL_HOUSE.u[1] + 1, POOL.v[1] + 5], POOLSIDE - 0.25, 9], [[SOUTH_POOL.u[0] - 7, SOUTH_POOL.v[0] - 7, SOUTH_POOL.u[1] + 7, SOUTH_POOL.v[1] + 7], LOW_POOL - 0.25, 8], [[TABLE[0] - 3.4, TABLE[1] - 6, TABLE[0] + 4.6, TABLE[1] + 7], POOLSIDE, 5],
  ] as const) y = level + (y - level) * smooth(0, fade, apart(u, v, ...box))
  return y
}

/** A white country house above the coast: its courts and roofs of pale clay, the dark pool, the olives and the bare mountain behind. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-96, -96, 100, 140)) }, { ring: flat(oval([120, -45], 92, 66, 0, 360, 16)) }],
  finer: { step: 4.5, reach: 62 },
  ground(u, v, given) {
    const out = apart(u, v, -84, -92, 190, 150)
    return laid(u, v) + (given - laid(u, v)) * smooth(0, 90, out)
  },
  look: {
    land: { base: ['#707a49', 0.65], road: '#a89a84', pavement: '#c2b193', kinds: { park: ['#7f8a4e', 0.8], rough: ['#8f8a56', 0.8], fairway: ['#769c48', 0.9], scrub: ['#767542', 0.8] } },
    trees: [{ kind: 'olive', share: 0.5, high: [0, 7] }, { kind: 'broad', share: 0.3 }, { kind: 'umbrella', share: 0.14, high: [6, 20] }, { kind: 'cypress', share: 0.06, high: [6, 20] }],
    town: { tiles: 'pantile', storey: 3.1, trim: '#3b4650', shops: 0, flat: '#d8c9ae', walls: ['#e6e1d6', '#e3dccd', '#e8e4da'], roofs: ['#c2a57c', '#b9976c', '#cdb389'], pitched: 1, chimneys: true, most: 11 },
  },
  near: { x: -110, z: -130, span: 310 },
  build(work) {
    house(work)
    longWing(work)
    poolHouse(work)
    longHouse(work)
    terrace(work)
    pools(work)
    laidTable(work)
    garden(work)
    golf(work)
    mountain(work)
    hillFarm(work)
    overSea(work)
    slopes(work)
  },
  paint,
}
