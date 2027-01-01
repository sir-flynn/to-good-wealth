import { smooth } from '../../kit/noise'
import type { Made } from '../kind'
import { boats } from './boats'
import { landmarks } from './landmarks'
import { life } from './life'
import { landAt } from './land'
import { SEABED } from './measures'
import { hills } from './hills'
import { paintLand } from './paint'
import { quays } from './quays'
import { rows } from './rows'
import { yacht } from './yacht'

/** A harbour on the Riviera, from the water. */
export const made: Made = {
  clears: [{ at: [-20, 0], within: 340 }],
  ground(u, v, y) {
    const near = smooth(430, 320, Math.hypot(u - 20, v))
    const given = y < 0 ? Math.min(y, SEABED) : y
    return near <= 0 ? given : given + (landAt(u, v) - given) * near
  },
  look: {
    land: { base: ['#2f3a20', 0.94], kinds: { wood: ['#2b361e', 0.94], park: ['#3b4626', 0.9] } },
    trees: [{ kind: 'broad', share: 0.62, tint: [0.74, 0.86, 0.72] }, { kind: 'umbrella', share: 0.2, tint: [0.78, 0.9, 0.76] }, { kind: 'olive', share: 0.1, high: [0, 9] }, { kind: 'cypress', share: 0.08 }],
  },
  near: { x: -200, z: -190, span: 300 },
  build(work) {
    quays(work)
    rows(work)
    hills(work)
    landmarks(work)
    yacht(work)
    boats(work)
    life(work)
  },
  paint: paintLand,
}
