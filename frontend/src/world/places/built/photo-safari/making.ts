import { smooth } from '../../kit/noise'
import type { Made } from '../kind'
import { animals, dust } from './animals'
import { camp } from './camp'
import { safari } from './car'
import { grass } from './grass'
import { offPool, paintGround } from './ground'
import { kopjes } from './kopje'
import { inTheTree } from './leopard'
import { FIRE, LODGE, POOL, TENT } from './measures'
import { odds, pool, thunderhead, trees } from './plain'
import { greatThorn } from './thorn'

/** A camp on the plains: a flat-topped thorn with a leopard in it, a car of friends below, a lamplit tent, and animals at the water. */
export const made: Made = {
  clears: [{ at: [0, 0], within: 430 }, ...LODGE.map((at) => ({ at, within: 60 }))],
  finer: { step: 4.5, reach: 63 },
  /** The camp lies level, and the waterhole in a hollow. */
  ground(u, v, y, was) {
    let high = y
    for (const [[a, b], near, far] of [[TENT.at, 7, 15], [FIRE, 3, 9]] as const) high += (was(a, b) - high) * (1 - smooth(near, far, Math.hypot(u - a, v - b)))
    const pool = offPool(u, v)
    if (pool > 2.2) return high
    const level = was(...POOL.at) - POOL.low
    return high + (level + (pool < 1.22 ? -0.07 - 0.5 * Math.max(0, 1 - pool) : (pool - 1.22) * 0.5 - 0.07) - high) * (1 - smooth(1.4, 2.2, pool))
  },
  look: {
    land: { base: ['#a8904e', 0.74], road: '#a98d68', pavement: '#b3976f', tufts: ['150,126,72', '120,112,62', '182,154,98', '98,90,50'], kinds: { park: ['#a08c54', 0.5], wood: ['#77713f', 0.5], scrub: ['#857c46', 0.5], rough: ['#a48d55', 0.5] } },
    trees: [{ kind: 'acacia', share: 1 }],
  },
  near: { x: -140, z: -110, span: 230 },
  build(work) {
    greatThorn(work)
    inTheTree(work)
    safari(work)
    camp(work)
    animals(work)
    kopjes(work)
    trees(work)
    pool(work)
    odds(work)
    dust(work)
    thunderhead(work)
    grass(work)
  },
  paint: paintGround,
}
