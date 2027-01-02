import type { Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { BACK, DEEP, FRONT, LEFT, RANGE, RIGHT, STONE, TOWER, WIDE } from './measures'
import { shade } from './tones'

type Bloom = Parameters<Work['flowers']>[0][number]
const [LEAF, ROSE] = [['#5d7f3c', '#6f9148', '#4d6e33', '#82a056'], ['#e7b7b0', '#f0d9cc', '#d98d8d', '#efe6d4']]
/** Where a narrow bed runs at the foot of the two front gables. */
export const BEDS: readonly (readonly [u0: number, u1: number])[] = [[LEFT + 0.2, -WIDE - 0.5], [WIDE + 0.5, RIGHT - 0.2]]

/** Old roses that climb where the sun is, beds of catmint and hollyhocks under the gables, and two pots by the arch. */
export function flowerings({ k, flowers, whole }: Work) {
  const random = chance(1620)
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  const [green, blooms]: Bloom[][] = [[], []]
  /** One that grows from a foot up a wall, by way of a few spots. `out` is the way the wall faces. */
  const climb = (line: readonly (readonly [u: number, y: number, v: number, spread: number])[], many: number, [p, q]: Spot) => {
    for (let i = 0; i < many; i++) {
      const t = random() * (line.length - 1)
      const [a, b, f] = [line[Math.floor(t)], line[Math.floor(t) + 1], t % 1]
      const mix = (n: 0 | 1 | 2 | 3) => a[n] + (b[n] - a[n]) * f
      const [aside, up, out] = [(random() - 0.5) * 2 * mix(3), (random() - 0.5) * 1.6 * mix(3), 0.05 + random() * 0.2]
      const spot = { at: [mix(0) + aside * Math.abs(q) + p * out, mix(2) + aside * Math.abs(p) + q * out] as const, y: Math.max(0.1, mix(1) + up) }
      green.push({ ...spot, size: 0.2 + random() * 0.22, colour: pick(LEAF) })
      if (i % 5 === 0) blooms.push({ ...spot, at: [spot.at[0] + p * 0.1, spot.at[1] + q * 0.1], size: 0.12 + random() * 0.08, colour: pick(ROSE) })
    }
  }
  k.group = 'own pots'
  climb([[RIGHT - 0.75, 0.2, FRONT, 0.16], [RIGHT - 0.95, 1.6, FRONT, 0.34], [RIGHT - 1.15, 2.7, FRONT, 0.5], [WIDE + RANGE / 2 + 0.1, 3.05, FRONT, 0.42], [WIDE + 0.9, 2.75, FRONT, 0.34]], whole ? 620 : 0, [0, 1])
  climb([[-TOWER.half - 0.35, 0.2, -DEEP, 0.14], [-TOWER.half - 0.4, 1.5, -DEEP, 0.24], [-TOWER.half - 0.7, 2.6, -DEEP, 0.36], [-TOWER.half - 2.2, 2.78, -DEEP, 0.2]], whole ? 260 : 0, [0, 1])
  climb([[LEFT, 0.2, BACK + 4, 0.2], [LEFT, 2, BACK + 4.6, 0.6], [LEFT, 2.7, BACK + 7, 0.5]], whole ? 300 : 0, [-1, 0])
  for (const [u0, u1] of BEDS) for (let i = 0; i < (whole ? 190 : 46); i++) {
    const [u, v] = [u0 + random() * (u1 - u0), FRONT + 0.18 + random() * 0.55]
    const tall = random() < 0.06 && v < FRONT + 0.45
    const size = (0.2 + random() * 0.16) * (whole ? 1 : 1.7)
    green.push({ at: [u, v], y: 0.1 + random() * 0.1, size: size * 1.2, colour: pick(LEAF) })
    if (tall) {
      const [high, colour] = [1 + random() * 0.9, pick(['#c98a92', '#e6cfc4', '#a8546a', '#e9dcb4'])]
      for (let n = 0; n < 12; n++) {
        const t = n / 12
        const near = [u + (random() - 0.5) * 0.14, v + (random() - 0.5) * 0.12] as const
        green.push({ at: near, y: t * high, size: 0.26 * (1 - t * 0.7), colour: pick(LEAF) })
        if (t > 0.35) blooms.push({ at: near, y: t * high + random() * 0.06, size: 0.15 - t * 0.06, colour })
      }
    }
   
    else blooms.push({ at: [u, v], y: 0.16 + random() * 0.16, size, colour: pick(['#8a86b8', '#9c98c6', '#77739f', '#e3ddcf']) })
  }
  for (const u of [-3.2, 3.6]) { // stone pots with geraniums
    const v = -DEEP + 0.75
    k.lathe('dressing', u, v, [[0.2, 0.03], [0.22, 0.08], [0.19, 0.14], [0.3, 0.46], [0.34, 0.5], [0.34, 0.56], [0.28, 0.56], [0.27, 0.48], [0, 0.48]], shade(STONE, 0.95), k.fine ? 14 : 8)
    for (let i = 0; i < 26; i++) {
      const [a, r] = [random() * 6.283, Math.sqrt(random()) * 0.3]
      const at = [u + Math.sin(a) * r, v + Math.cos(a) * r] as const
      green.push({ at, y: 0.52 + random() * 0.12, size: 0.22, colour: pick(LEAF) })
      if (i % 2) blooms.push({ at, y: 0.66 + random() * 0.14, size: 0.14, colour: pick(['#b8392f', '#c9473a']) })
    }
  }
  flowers(green, 'hedge', true)
  flowers(blooms, 'flower', true)
}
