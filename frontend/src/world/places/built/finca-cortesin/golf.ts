import type { Point, Spot } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { GREEN } from './measures'

/** The bunkers: their middles, how large, and where their lobes begin. */
export const BUNKERS: readonly (readonly [Spot, number, number])[] = [
  [[GREEN[0] + 15, GREEN[1] + 9], 6.2, 0.4], [[GREEN[0] - 13, GREEN[1] + 11], 5, 2], [[GREEN[0] + 7, GREEN[1] - 15], 5.4, 1.1], [[GREEN[0] + 34, GREEN[1] - 14], 6.6, 3], [[GREEN[0] + 22, GREEN[1] + 29], 5.8, 4.2],
]
/** The clean lobed edge of a bunker, `grown` metres outside it. */
export const lobed = ([[u, v], size, run]: (typeof BUNKERS)[number], grown = 0, steps = 30): Spot[] => Array.from({ length: steps }, (_, i) => {
  const a = i / steps * Math.PI * 2
  const r = size * (1 + 0.2 * Math.sin(a * 3 + run) + 0.12 * Math.sin(a * 2 - run * 1.7)) + grown
  return [u + Math.sin(a) * r * 1.25, v + Math.cos(a) * r * 0.8]
})

/** A green with its plain flag, and white sand under raised lips of grass. */
export function golf({ k, at, whole }: Work) {
  k.group = 'own golf'
  const [u, v] = GREEN
  const y = at(u, v)
  k.lathe('gloss', u, v, [[0.018, y], [0.014, y + 2.3]], '#f0ece2', 5)
  for (const way of [0, 1]) {
    const flag: Point[] = [[u, y + 2.28, v], [u, y + 1.8, v], [u + 0.15, y + 2.02, v + 0.68]]
    k.tri('canvas', flag[way ? 1 : 0], flag[way ? 0 : 1], flag[2], '#d9b23c')
  }
  const steps = whole ? 44 : 20
  for (const bunker of BUNKERS) {
    const middle = at(...bunker[0])
    const on = ([a, b]: Spot, up: number): Point => [a, at(a, b) + up, b]
    // higher behind than before, as seen from the course, and round over its top
    const rise = (n: number) => 0.3 + 0.34 * Math.max(0, -Math.sin(n / steps * Math.PI * 2))
    const rings = [[0, 0.08], [0.16, 0.72], [0.55, 1], [1.3, 0.62], [3.2, -0.16]].map(([grown, up]) => lobed(bunker, grown, steps).map((spot, n) => on(spot, up === 0.08 ? up : up * rise(n))))
    const up: Point = [0, 1, 0]
    for (let i = 0; i < steps; i++) {
      const j = (i + 1) % steps
      const edge = lobed(bunker, 0.05, steps)
      k.tri('sand', [bunker[0][0], middle + 0.06, bunker[0][1]], on(edge[i], 0.13), on(edge[j], 0.13), '#f2dcaa')
      for (let r = 0; r + 1 < rings.length; r++) k.quad('turf', rings[r][i], rings[r + 1][i], rings[r + 1][j], rings[r][j], r ? '#7f9440' : '#66783a', undefined, r ? [up, up, up, up] : undefined)
    }
  }
}
