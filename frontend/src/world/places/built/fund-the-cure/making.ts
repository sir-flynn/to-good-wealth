import { smooth } from '../../kit/noise'
import { flat } from '../curves'
import type { Clear, Made } from '../kind'
import { armGlass, arms } from './arms'
import { court } from './court'
import { far } from './far'
import { grounds, LAKE, paintGrounds } from './grounds'
import { avenueAt, TURN } from './measures'
import { BLOCKS, CHIMNEY, HOSPITAL, LONG_LABS, neighbours, PARKING, ROUNDED, SLABS } from './neighbours'
import { apart } from './parts'
import { rooms } from './rooms'
import { street, streetGlass } from './street'
import { towers } from './towers'

/** What the map has where we build: nothing of it within the plot, and no houses where we put a better one. */
const clears: Clear[] = [
  { ring: flat([[avenueAt(-170) - 13, -170], [170, -170], [170, 104], [avenueAt(104) - 13, 104]]), of: ['houses', 'trees', 'hedges', 'water'] },
  { ring: flat([[avenueAt(-170) - 13, -170], [116, -170], [116, 104], [avenueAt(104) - 13, 104]]), of: ['streets'] },
  ...[...BLOCKS, ...SLABS].map(({ at, wide, deep }): Clear => ({ at, within: Math.max(wide, deep) * 0.72, of: ['houses', 'trees'] })),
  { at: HOSPITAL, within: 86, of: ['houses', 'trees'] }, { at: ROUNDED, within: 92, of: ['houses', 'trees'] }, { at: LONG_LABS, within: 70, of: ['houses', 'trees'] },
  { at: PARKING, within: 42, of: ['houses', 'trees'] }, { at: CHIMNEY, within: 14, of: ['houses', 'trees'] }, { at: LAKE, within: 32 },
]

/** The research centre: its two arms and the street between them, the court with the helix before it, and the flat green campus round about. */
export const made: Made = {
  turn: TURN,
  clears,
  finer: { step: 4.5, reach: 60 },
  /** The plot, the avenue and the street lie dead level. Beyond them the land is as it is. */
  ground(u, v, given) {
    const out = Math.hypot(Math.max(-120 - u, 0, u - 110), Math.max(-120 - v, 0, v - 112))
    return given * smooth(0, 60, out)
  },
  look: {
    land: { base: ['#66743a', 0.62], road: '#55565a', pavement: '#a8a093', kinds: { field: ['#9aa055', 0.75], park: ['#64803c', 0.85], paved: ['#b0a897', 0.9], parking: ['#6c6a6a', 0.9] }, tufts: ['112,126,62', '72,92,40', '150,148,88', '132,140,70'] },
    trees: [{ kind: 'broad', share: 0.72 }, { kind: 'birch', share: 0.16 }, { kind: 'poplar', share: 0.06 }, { kind: 'fir', share: 0.06 }],
    town: { walls: ['#b08a6e', '#c9bfae', '#a67c62', '#d0c8b8', '#b79a80'], roofs: ['#7a5a4a', '#66625f', '#84604c'], pitched: 0.85, chimneys: true, lamps: true, storey: 3, flat: '#9a9892', trim: '#e2ddd0' },
  },
  near: { x: -150, z: -130, span: 300 },
  build(work) {
    const { detail } = work
    arms(work)
    towers(work)
    rooms(work)
    street(work)
    court(work)
    neighbours(work)
    grounds(work)
    far(work)
    // glass last, for what is behind it has to be there already: first the street, which lies behind the arms from either side, then they
    apart(work, { casts: false, receives: false }, 'own glass of the street', (k) => streetGlass(k, detail.mouldings))
    apart(work, { casts: false, receives: false }, 'own glass', armGlass)
  },
  paint: paintGrounds,
}
