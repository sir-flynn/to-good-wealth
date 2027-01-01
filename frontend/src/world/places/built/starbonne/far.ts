import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { Baker, type Stuff } from './bake'
import { city, lanterns } from './city'

// The neighbours: pale houses with flat roofs on the ridges round about, lit for the evening. All of them are made up.

const RAD = Math.PI / 180

/** Seen from before the pool: an angle from the front round to the right. They go all round the hill, closer together at both sides of the house, and a few stand below. */
const WAYS = [...Array.from({ length: 20 }, (_, i) => 66 + i * 12.1 - 9 * Math.sin(i / 19 * Math.PI * 4)), ...[0, 1].flatMap((i) => [318 + i * 16, 24 + i * 17])]

/** Low pale houses, each a few boxes on a shelf of its own. Each stands where the land lifts it into sight, and where it is not too steep: which way, how far, and how wide. */
function houses(at: Work['at']) {
  const random = chance(17)
  const EYE = [5, 3, 36] as const
  return WAYS.map((way) => {
    const turn = (way + (random() - 0.5) * 5) * RAD
    const nearest = 150 + random() * 130
    let [best, found, hidden] = [-Infinity, nearest, -Infinity]
    for (let r = 90; r < nearest + 260; r += 10) {
      const [u, v] = [EYE[0] + Math.sin(turn) * r, EYE[2] + Math.cos(turn) * r]
      const y = at(u, v)
      const up = (y + 3 - EYE[1]) / r
      const steep = Math.hypot(at(u + 9, v) - at(u - 9, v), at(u, v + 9) - at(u, v - 9)) / 18
      const worth = Math.min(0, up - hidden) * 12 + up - steep * 0.35
      if (r >= nearest && worth > best) [best, found] = [worth, r]
      hidden = Math.max(hidden, (y - EYE[1]) / r)
    }
    return [EYE[0] + Math.sin(turn) * found, EYE[2] + Math.cos(turn) * found, 20 + random() * 9] as const
  })
}

function neighbours(work: Work, baker: Baker) {
  const { at, plant, detail } = work
  const lit: [number, number, number, number][] = []
  const { k } = baker
  const random = chance(404)
  k.group = 'own neighbours'
  const green: Parameters<Work['plant']>[1][number][] = []
  for (const [u, v, wide] of houses(at)) {
    const face = Math.atan2(5 - u, 36 - v) + (random() - 0.5) * 0.9
    const [c, s] = [Math.cos(face), Math.sin(face)]
    const spot = (a: number, b: number): readonly [number, number] => [u + a * c + b * s, v - a * s + b * c]
    const ground = 0.3 + Math.hypot(u, v) * 0.004 + Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(...spot(a * wide * 0.5, b * 6))))
    const box = (stuff: Stuff, [a0, a1]: readonly [number, number], [y0, y1]: readonly [number, number], [b0, b1]: readonly [number, number], colour: string, glass?: 'front') => {
      const p = (a: number, y: number, b: number): Point => { const [x, z] = spot(a, b); return [x, ground + y, z] }
      const side = (one: readonly [number, number], two: readonly [number, number], what: Stuff) => k.quad(what, p(one[0], y0, one[1]), p(two[0], y0, two[1]), p(two[0], y1, two[1]), p(one[0], y1, one[1]), colour, [[0, y0], [Math.hypot(two[0] - one[0], two[1] - one[1]), y0], [Math.hypot(two[0] - one[0], two[1] - one[1]), y1], [0, y1]])
      side([a0, b1], [a1, b1], glass ? 'windows' : stuff)
      side([a1, b1], [a1, b0], glass ? 'windows' : stuff)
      side([a1, b0], [a0, b0], glass ? 'windows' : stuff)
      side([a0, b0], [a0, b1], stuff)
      k.quad(stuff, p(a0, y1, b1), p(a1, y1, b1), p(a1, y1, b0), p(a0, y1, b0), colour)
      k.quad(stuff, p(a0, y0, b0), p(a1, y0, b0), p(a1, y0, b1), p(a0, y0, b1), colour)
    }
    const [half, pale] = [wide / 2, ['#8f8676', '#9a917f', '#8a7c68', '#7f786c'][Math.floor(random() * 4)]]
    box('stone', [-half - 3, half + 3], [-9, 0.1], [-7, 9], '#5f5445')
    box('plaster', [-half, half], [0, 3.3], [-6, 4], pale, 'front')
    box('plaster', [-half - 0.8, half + 1.2], [3.3, 3.7], [-6.5, 5.6], '#8f897d')
    const [a, b] = random() < 0.5 ? [-half, half * 0.3] : [-half * 0.2, half]
    box('plaster', [a, b], [3.7, 6.9], [-5.6, 2.6], pale, 'front')
    box('plaster', [a - 1, b + 1], [6.9, 7.25], [-6.2, 4], '#8f897d')
    for (const [p, y, out, size] of [[-half * 0.5, 2.3, 8, 1.5], [half * 0.55, 2.3, 8, 1.2], [half + 4, 1.4, 5, 0.9], [-half - 5, 1.2, 10, 0.8], [(a + b) / 2, 5.6, 6, 1.3]]) { const [x, z] = spot(p, out); lit.push([x, ground + y, z, size]) }
    for (let i = 0; i < (detail.garden === 'whole' ? 7 : detail.shadows ? 3 : 1); i++) {
      const [x, z] = spot((random() - 0.5) * wide * 1.8, (random() < 0.5 ? -10 : 12) + random() * 5)
      green.push({ at: [x, z], high: 4 + random() * 6, wide: 2.2 + random() * 1.6, tint: new Color(0.62, 0.72, 0.64) })
    }
  }
  plant('broad', green, 0)
  lanterns(work, lit)
}

export function far(work: Work) {
  const baker = new Baker(chance(3), 1e6)
  neighbours(work, baker)
  city(work, baker)
  baker.raise(work.to, { casts: false, plain: true })
}
