import { Color, Vector3 } from 'three'
import type { Random } from '../../kit/random'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { Clay, mixed } from './Clay'
import { LOOSE } from './measures'

// Small things that grow, each a few bent strips that the sun shines through.

interface Blade { at: readonly [number, number, number]; turn: number; /** How steeply it rises, 0 to 1.5, and how much it hangs at its tip. */ rise: number; hangs?: number; long: number; wide: number; dark: string; light: string; steps?: number; /** Whether it ends in a point, and where along it is widest. */ widest?: number }

/** One leaf or blade of grass: a strip that arches, darker at its root. */
export function blade(clay: Clay, { at: [x, y, z], turn, rise, hangs = 0.5, long, wide, dark, light, steps = 2, widest = 0.45 }: Blade) {
  const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
  const points: Parameters<Clay['put']>[1][number][] = []
  const index: number[] = []
  const up = new Vector3(dx * 0.35, 0.9, dz * 0.35)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const out = long * Math.cos(rise) * (t + 0.2 * hangs * t * t)
    const high = long * Math.sin(rise) * t - long * hangs * t * t * 0.6
    const w = i === steps ? 0 : wide / 2 * (t < widest ? 0.35 + 0.65 * t / widest : 1 - (t - widest) / (1 - widest) * 0.8)
    const colour: Color = mixed(dark, light, 0.15 + t * 0.85)
    for (const s of i === steps ? [0] : [-1, 1]) points.push({ at: new Vector3(x + dx * out + dz * s * w, y + high, z + dz * out - dx * s * w), light: up, colour, s: 0, t })
    if (i < steps - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    else if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2)
  }
  clay.put(LOOSE.leaf, points, index)
}

/** A broad leaf that is hollow like a hand, its edge in frills. */
export function leafOf(clay: Clay, { turn, rise, long, wide, dark, light }: { turn: number; rise: number; long: number; wide: number; dark: string; light: string }) {
  const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
  clay.skin(LOOSE.leaf, 4, 3, (p, q, out) => {
    const side = (p - 0.5) * 2
    const w = wide / 2 * (0.25 + 0.75 * Math.sin(Math.min(1, q * 1.15) * 1.9) ** 0.7) * side
    const away = long * (Math.cos(rise) * q * (1 - 0.18 * side * side))
    const up = long * (Math.sin(rise) * q * (1 - 0.2 * side * side) + 0.26 * side * side * q - 0.3 * q ** 3) + 0.014 * Math.sin(p * 19 + turn * 3) * q * Math.abs(side)
    return out.set(dx * away + dz * w, up + 0.005, dz * away - dx * w)
  }, (along, round) => mixed(dark, light, 0.15 + along * 0.75 - 0.3 * Math.max(0, 1 - Math.abs(round - 0.5) * 9)))
}

/** The head of a marigold: rings of petals over one another. */
export function head(clay: Clay, [x, y, z]: readonly [number, number, number], r: number, colour: string, turn: number) {
  clay.skin(LOOSE.leaf, 10, 2, (p, q, out) => {
    const a = -p * 6.2832 + turn
    const far = r * (1 - q) * (1 + 0.12 * Math.cos(p * 62.8))
    return out.set(x + Math.sin(a) * far, y + r * 0.62 * Math.sin(q * 1.5708) + (q < 0.1 ? 0.006 * Math.cos(p * 62.8) : 0), z + Math.cos(a) * far)
  }, (along) => mixed(colour, '#8f3f12', 0.35 * Math.sin(along * 9)), undefined, true)
}

/** A fruit, a bud, a head of clover: eight faces and no more, unless it is seen from close by. */
export function berry(clay: Clay, [x, y, z]: readonly [number, number, number], r: number, colour: string, tall = 1, round = false) {
  if (round) return clay.ball('shiny', [x, y, z], [r, r * tall, r], colour, 6)
  const [c, points, index]: [Color, Parameters<Clay['put']>[1][number][], number[]] = [mixed(colour, colour, 0), [], []]
  for (const [a, b, d] of [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]]) points.push({ at: new Vector3(x + a * r, y + b * r * tall, z + d * r), light: new Vector3(a, b + 0.3, d), colour: c, s: 0, t: 0 })
  for (let i = 0; i < 4; i++) index.push(0, 1 + (i + 1) % 4, 1 + i, 5, 1 + i, 1 + (i + 1) % 4)
  clay.put(LOOSE.leaf, points, index)
}

export interface Spot3 { at: readonly [u: number, v: number]; y?: number; size?: number; tint?: number; turn?: number }
/** Sets many of one plant down, each turned, of its own size and a little lighter or darker than the next. */
export function sown({ to, at, detail }: Work, name: string, make: (clay: Clay) => void, spots: readonly Spot3[], random: Random, casts = false) {
  const clay = new Clay()
  make(clay)
  const stands = spots.map(({ at: [u, v], y = at(u, v), size = 1, tint = 1, turn = random() * 6.283 }): Stand => {
    const light = tint * (0.84 + random() * 0.32)
    return { at: [u, y, v], turn, size, colour: new Color(light * (0.94 + random() * 0.12), light, light * (0.88 + random() * 0.16)) }
  })
  for (const [finish, shape] of clay.shapes()) to.crowd(to.shape(`${name} ${finish}`, () => shape), stands, { name: `own ${name} ${finish}`, frame: 'building', finish, receives: true, casts: casts && detail.garden === 'whole' })
}
