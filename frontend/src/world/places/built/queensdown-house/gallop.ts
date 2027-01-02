import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import type { House } from './casements'
import { drape } from './drape'
import { tube } from './house'
import { WHITE } from './measures'
import { beside, climb, FROM, HALF, RAILS, TO } from './path'

const [SAND, TUBE, HIGH] = ['#a98459', 0.042, 1.25]
/** Posts stand so far apart, and lean out from the sand. */
const [EVERY, RAKE] = [2.6, 0.34]

/** The strip of sand, and white plastic rails on both sides of it, all the way from the fold to the brow. */
export function gallop(k: House, work: Work) {
  const { detail } = work
  const fine = detail.mouldings
  const strips: [number, number, number][] = [[FROM, -60, fine ? 40 : 20], [-60, 60, fine ? 60 : 30], [60, TO, fine ? 50 : 25]]
  for (const [from, to, steps] of strips) {
    drape(work, 'gallop', 'sand', [steps, 4], (s, t) => {
      const u = from + (to - from) * s
      const by = (t - 0.5) * 2 * (HALF + 0.35)
      const [a, b] = beside(u, by)
      return { u: a, v: b, metres: [by, u], lift: climb(u) - work.at(a, b) + 0.06 }
    }, SAND)
  }
  k.group = 'own rails'
  const count = Math.floor((TO - FROM) / EVERY)
  const head = (i: number, side: number): Point => {
    const u = FROM + i * EVERY
    const [a, b] = beside(u, side * RAILS)
    return [a, climb(u) + HIGH, b]
  }
  const sides = fine ? 6 : 4
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
    const [a, b] = [head(i, side), head(i + 1, side)]
    const near = Math.abs(a[0]) < 75
    const far = Math.hypot(a[0], a[2])
    // far off it is drawn a little stouter, or it breaks up into dots
    const r = TUBE * (1 + Math.max(0, far - 70) / 220)
    tube(k, a, b, r, WHITE, near ? sides : 3)
    if (!fine && (i % 2 || far > 130)) continue
    const [u, v] = beside(a[0], side * (RAILS + RAKE))
    const foot: Point = [u, Math.min(climb(a[0]), work.at(u, v)) - 0.15, v]
    tube(k, foot, [a[0], a[1] - 0.02, a[2]], r * 0.85, WHITE, near ? sides : 3)
  }
}
