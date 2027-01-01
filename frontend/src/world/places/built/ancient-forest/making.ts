import { smooth } from '../../kit/noise'
import type { Made } from '../kind'
import { air } from './air'
import { conifers, hollowBy } from './conifers'
import { creatures } from './creatures'
import { deadwood } from './deadwood'
import { floor } from './floor'
import { groveOf } from './grove'
import { maples } from './maples'
import { LIFT, OURS } from './measures'
import { undergrowth } from './undergrowth'
import { people, walk } from './walk'

/** The Hall of Mosses in the Hoh rain forest: old maples under curtains of moss, one giant spruce, a small path, and quiet. */
export const made: Made = {
  // all that the map has here are trees, and those near the grove are ours
  // and nobody lives in this forest: what stands by its road is hidden from everywhere but the air
  clears: [{ at: [0, 0], within: OURS }, { at: [0, 0], within: 900, of: ['houses'] }],
  // the land lies under a floor of our own
  ground: (u, v, y) => y - LIFT * smooth(OURS + 9, OURS - 4, Math.hypot(u, v)),
  look: {
    land: { base: ['#26321a', 0.9] },
    trees: [{ kind: 'spruce', share: 0.5, tint: [1.1, 1.1, 0.9], high: [14, 80] }, { kind: 'fir', share: 0.35, tint: [0.9, 1, 0.8] }, { kind: 'broad', share: 0.15, tint: [1, 1.05, 0.7], high: [0, 24] }],
  },
  build(work) {
    const grove = groveOf(work)
    floor(grove)
    maples(grove)
    conifers(grove)
    undergrowth(grove)
    deadwood(grove)
    walk(grove)
    people(grove, hollowBy(205))
    creatures(grove)
    air(grove)
  },
}
