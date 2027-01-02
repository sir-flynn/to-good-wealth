import { smooth } from '../../kit/noise'
import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { city, flags, mast, MAST } from './far'
import { house } from './house'
import { REACH, SUNK, TURN } from './measures'
import { roof } from './roof'
import { rows } from './rows'
import { street } from './street'
import { traffic } from './traffic'
import { wing } from './wing'

/** Metres round what we build in which the map's own ground is put level with our streets, and in which it finds its own height again. */
const [LEVEL, GIVES] = [26, 90]

/** Claridge's from the crossing at its corner: the old house and its tower, the ballroom wing, the white storeys on top, and the streets round it. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-REACH, -REACH, REACH, REACH)) }, { at: MAST, within: 36, of: ['houses', 'trees'] }],
  /** Under the streets that we lay the ground is out of the way; where they end, it is just below them. */
  ground(u, v, given) {
    const apart = Math.max(Math.abs(u), Math.abs(v)) - REACH
    if (apart < -12) return -SUNK
    return -0.16 + (given + 0.16) * smooth(LEVEL, LEVEL + GIVES, apart)
  },
  look: {
    land: { base: ['#7d7a74', 0.6], road: '#45464a', pavement: '#a39c8e' },
    town: { walls: ['#8b6a50', '#7d5b45', '#d3cdbf', '#c9bfab', '#9f5240', '#94735a'], roofs: ['#55585e', '#60636a', '#4f5157'], flat: '#77787a', pitched: 0.5, chimneys: true, spires: true, lamps: true, storey: 3.4, trim: '#dcd7cb', shops: 0.4 },
    trees: [{ kind: 'broad', share: 1 }],
  },
  build(work) {
    house(work)
    wing(work)
    roof(work)
    street(work)
    rows(work)
    traffic(work)
    flags(work)
    mast(work)
    city(work)
  },
}
