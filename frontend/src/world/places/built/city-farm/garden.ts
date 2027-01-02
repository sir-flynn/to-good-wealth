import type { Point } from '../../kit/building/Faces'
import { chance, type Random } from '../../kit/random'
import type { Work } from '../kind'
import { rect } from '../curves'
import { Clay, stand } from './Clay'
import { berry, blade, head, leafOf, sown, type Spot3 } from './leaf'
import { beam, railed } from './make'
import { BEDS, FILM, GALVANISED, LOOSE, SLEEPER, SOIL, TUNNEL } from './measures'
import { person, pupil } from './people'

type Crop = 'tomatoes' | 'beans' | 'kale' | 'beetroot' | 'flowers' | 'lettuce'
/** How each grows, in so many leaves, and metres between two of them. */
const CROPS: Record<Crop, { every: number; grow(clay: Clay, random: Random, full: boolean): void }> = {
  tomatoes: { every: 0.58, grow(clay, random, full) { // tied to a cane, red and yellow
    clay.bar('wood', [0, 0, 0], [0.02, 1.95, 0.01], 0.011, '#b59a6a', 3)
    const n = full ? 24 : 9
    for (let i = 0; i < n; i++) blade(clay, { at: [0, 0.2 + i / n * 1.5, 0], turn: i * 2.4, rise: 0.35, hangs: 0.9, long: 0.42 - i / n * 0.14, wide: full ? 0.19 : 0.36, dark: '#38552a', light: '#76983f' })
    for (let i = 0; i < (full ? 8 : 4); i++) {
      const a = i * 2.1 + random() * 0.5
      berry(clay, [Math.sin(a) * 0.17, 0.32 + i * (full ? 0.16 : 0.3), Math.cos(a) * 0.17], full ? 0.045 : 0.07, i % 4 === 2 ? '#d99a2c' : i % 5 === 3 ? '#8f9a3c' : '#b8321f', 0.88, full)
    }
  } },
  beans: { every: 0.62, grow(clay, _, full) { // runners on canes, in red flower
    clay.bar('wood', [-0.1, 0, 0], [0.12, 2.2, 0], 0.011, '#b59a6a', 3)
    const n = full ? 20 : 9
    for (let i = 0; i < n; i++) blade(clay, { at: [-0.1 + i / n * 0.2, 0.15 + i / n * 1.95, 0], turn: i * 2.4, rise: 0.15, hangs: 0.7, long: 0.25, wide: full ? 0.2 : 0.34, dark: '#33562b', light: '#6c9a42' })
    if (full) for (let i = 0; i < 6; i++) berry(clay, [Math.sin(i * 2.3) * 0.13, 0.6 + i * 0.24, Math.cos(i * 2.3) * 0.13], 0.03, '#d8452e')
  } },
  kale: { every: 0.5, grow(clay, _, full) {
    for (let i = 0; i < (full ? 14 : 6); i++) blade(clay, { at: [0, 0.1, 0], turn: i * 2.4, rise: 0.55 + i * 0.07, hangs: 0.8, long: 0.46 - i * 0.012, wide: full ? 0.15 : 0.26, dark: '#3b5a4c', light: '#8bab8a', steps: 3, widest: 0.6 })
  } },
  beetroot: { every: 0.36, grow(clay, _, full) {
    for (let i = 0; i < (full ? 8 : 5); i++) blade(clay, { at: [0, 0, 0], turn: i * 2.4, rise: 0.95, hangs: 0.4, long: 0.34, wide: full ? 0.11 : 0.17, dark: '#7a1f3c', light: '#5f8a45', widest: 0.65 })
    berry(clay, [0, 0.01, 0], 0.05, '#6e1c38')
  } },
  lettuce: { every: 0.38, grow(clay, _, full) { // outer leaves that lie open, and a heart that is still closed
    if (full) for (let i = 0; i < 11; i++) leafOf(clay, { turn: i * 2.4, rise: 0.34 + i * 0.1, long: 0.2 - i * 0.009, wide: 0.19 - i * 0.008, dark: i % 3 ? '#4c7430' : '#5f6a34', light: '#9dbb58' })
    else for (let i = 0; i < 7; i++) blade(clay, { at: [0, 0, 0], turn: i * 2.4, rise: 0.5 + i * 0.12, hangs: 0.4, long: 0.25, wide: 0.2, dark: '#4f7a30', light: '#9dbb58', widest: 0.72 })
  } },
  flowers: { every: 0.34, grow(clay, _, full) { // marigolds, which keep the fly away
    for (let i = 0; i < (full ? 10 : 5); i++) blade(clay, { at: [0, 0.03 * (i % 4), 0], turn: i * 2.4, rise: 0.95, hangs: 0.35, long: 0.27, wide: 0.1, dark: '#3f5a2c', light: '#6f8f40' })
    for (let i = 0; i < 4; i++) head(clay, [Math.sin(i * 1.7) * 0.11, 0.22 + (i % 2) * 0.05, Math.cos(i * 1.7) * 0.11], 0.04, i % 2 ? '#c8641c' : '#dd9226', i * 0.4)
  } },
}

/** Where a crop stands in a box, in rows a little out of true. */
function rows(crop: Crop, [u0, v0, u1, v1]: readonly [number, number, number, number], y: number | undefined, random: Random, sparse: number): Spot3[] {
  const every = CROPS[crop].every * sparse
  const [n, m] = [Math.max(1, Math.round((u1 - u0) / every)), Math.max(1, Math.round((v1 - v0) / every))]
  return Array.from({ length: n * m }, (_, i) => ({ at: [u0 + (i % n + 0.5) * (u1 - u0) / n + (random() - 0.5) * 0.08, v0 + (Math.floor(i / n) + 0.5) * (v1 - v0) / m + (random() - 0.5) * 0.08], y, size: (0.84 + random() * 0.3) * (sparse > 1 ? 1.18 : 1) }))
}

/** Six beds walled with old sleepers, the tunnel behind them, and the strips of vegetables in the south. */
export function garden(work: Work) {
  const { k, at, to, whole, detail } = work
  const random = chance(61)
  const [beds, open] = [new Map<Crop, Spot3[]>(), new Map<Crop, Spot3[]>()]
  const sow = (crop: Crop, spots: Spot3[], where = beds) => where.set(crop, [...(where.get(crop) ?? []), ...spots])
  const sparse = whole ? 1 : detail.shadows ? 1.25 : 1.6
  k.group = 'own beds'
  const { west, north, wide, long, high, path } = BEDS
  const order: Crop[] = ['tomatoes', 'beans', 'kale', 'tomatoes', 'lettuce', 'beetroot']
  for (let row = 0; row < 3; row++) for (let column = 0; column < 2; column++) {
    const [u, v] = [west + column * (wide + path + 0.6), north + row * (long + path)]
    const y = at(u + wide / 2, v + long / 2)
    for (let c = 0; c < 3; c++) { // three courses, lapped at the corners
      const up = y + 0.1 + c * 0.2
      const lap = c % 2 ? 0.11 : -0.11
      for (const s of [0.11, wide - 0.11]) beam(k, 'wood', [u + s, up, v - lap + 0.11], [u + s, up, v + long + lap - 0.11], 0.22, 0.19, SLEEPER)
      for (const s of [0.11, long - 0.11]) beam(k, 'wood', [u + lap + 0.11, up, v + s], [u + wide - lap - 0.11, up, v + s], 0.22, 0.19, c % 2 ? SLEEPER : '#564434')
    }
    k.cap('rock', rect(u + 0.2, v + 0.2, u + wide - 0.2, v + long - 0.2), y + high - 0.07, SOIL)
    const crop = order[row * 2 + column]
    sow(crop, rows(crop, [u + 0.3, v + 0.3, u + wide - 0.3, v + long - 0.3], y + high - 0.08, random, sparse))
    if (whole) sow('flowers', rows('flowers', [u + 0.22, v + 0.2, u + wide - 0.22, v + 0.45], y + high - 0.08, random, 1))
  }
  // strips in open soil beyond the paddock
  const strips: Crop[] = ['lettuce', 'kale', 'beetroot', 'beans', 'kale', 'lettuce', 'tomatoes']
  strips.forEach((crop, i) => sow(crop, rows(crop, [-6 + i * 5.4, 27, -2.2 + i * 5.4, whole ? 41 : 36], undefined, random, sparse * (whole ? 1.5 : detail.shadows ? 2.3 : 3.6)), open))
  // those in the strips are seen from afar, and plainer
  for (const [name, all] of [['', beds], ['strip of ', open]] as const) for (const [crop, spots] of all) sown(work, name + crop, (clay) => CROPS[crop].grow(clay, chance(crop.length), whole && !name), spots, random, crop === 'tomatoes' || crop === 'beans')
  k.group = 'own garden fence'
  railed(k, [[-8, 24.5], [34, 24.5], [34, 43]], at, { high: 0.95, rails: 2, every: whole ? 2.4 : 3.5, colour: '#85705a', gaps: [[20, 22]] })
  tunnel(work, random, sparse)
  if (!whole) return
  const clay = new Clay(0.5)
  clay.within(stand([21.1, at(21, 1), 1.2], -1.45), () => person(clay, pupil(6, { hands: [[0.08, 0.86, 0.34], [-0.16, 0.6, 0.1]], nod: 8 })))
  clay.within(stand([21.1, at(21, 7), 7.6], 1.4), () => person(clay, pupil(1, { hands: [[0.12, 0.7, 0.3], [-0.1, 0.7, 0.3]], leans: 22, nod: 14 })))
  clay.within(stand([16.2, at(16, 8), 8.2], 1.7), () => person(clay, pupil(8, { hands: [[0.14, 0.72, 0.24], [-0.14, 0.6, 0.08]], leans: 12, nod: 18 })))
  clay.raise(to, 'own class in the beds')
}

/** Hoops of steel under milky film, seedlings on benches, and two lamps. Its doors stand open to the south. */
function tunnel(work: Work, random: Random, sparse: number) {
  const { k, at, to, whole, detail } = work
  const { at: [u, v], wide, long, high } = TUNNEL
  const y = at(u, v)
  const clay = new Clay(whole ? 1 : 0.6)
  const arch = (t: number): readonly [number, number] => { // upright at the foot, round over the top
    const a = (t - 0.5) * Math.PI
    return [Math.sin(a) * wide / 2 * (1 - 0.06 * Math.cos(a * 2) + 0.06), Math.cos(a) ** 0.78 * high]
  }
  const [v0, v1] = [v - long / 2, v + long / 2]
  clay.skin(LOOSE.film, 16, whole ? 14 : 4, (p, q, out) => {
    const [x, up] = arch(1 - p)
    const sag = 0.035 * Math.abs(Math.sin(q * long / 1.86 * Math.PI)) // drawn in between the hoops
    return out.set(u + x * (1 - sag), y + up * (1 - sag * 0.7), v0 + q * long)
  }, FILM, [8, long])
  const pole = (a: Point, b: Point, r = 0.022) => clay.bar('shiny', a, b, r, GALVANISED, 4)
  const hoops = whole ? 7 : 3
  const pieces = whole ? 12 : 6
  for (let i = 0; i <= hoops; i++) for (let j = 0; j < pieces; j++) {
    const [[a, b], [c, d]] = [arch(j / pieces), arch((j + 1) / pieces)]
    const z = v0 + i * long / hoops
    pole([u + a, y + b, z], [u + c, y + d, z])
  }
  pole([u, y + high, v0], [u, y + high, v1])
  // its ends: film to either side of an opening with a wooden frame
  for (const z of [v0, v1]) {
    const door = 0.62
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const t = (n: number) => 0.5 + s * (0.5 - n * (0.5 - 0.075) / 5)
        const [[a, b], [c, d]] = [arch(t(j)), arch(t(j + 1))]
        clay.face(LOOSE.film, [[u + a, y, z], [u + c, y, z], [u + c, y + d, z], [u + a, y + b, z]], FILM)
      }
      beam(k, 'wood', [u + s * door, y, z], [u + s * door, y + high - 0.06, z], 0.09, 0.09, '#a58a62', 'e')
    }
    beam(k, 'wood', [u - door, y + 2.1, z], [u + door, y + 2.1, z], 0.09, 0.09, '#a58a62', 'e')
  }
  k.group = 'own tunnel'
  for (const s of [-1, 1]) { // a board along the foot, and a bench
    beam(k, 'wood', [u + s * wide / 2 * 0.99, y + 0.14, v0], [u + s * wide / 2 * 0.99, y + 0.14, v1], 0.05, 0.28, '#7a644c')
    beam(k, 'wood', [u + s * 1.75, y + 0.8, v0 + 0.5], [u + s * 1.75, y + 0.8, v1 - 0.5], 1, 0.06, '#a58a62')
    for (let i = 0; i < 5; i++) beam(k, 'wood', [u + s * 1.35, y, v0 + 0.8 + i * (long - 1.6) / 4], [u + s * 1.35, y + 0.78, v0 + 0.8 + i * (long - 1.6) / 4], 0.07, 0.07, '#8d7355', 'e')
    const pots = rows('lettuce', [u + s * 1.75 - 0.4, v0 + 0.7, u + s * 1.75 + 0.4, v1 - 0.7], y + 0.95, random, sparse * (detail.shadows ? 1.1 : 1.6))
    sown(work, `seedlings ${s}`, (c) => {
      CROPS.lettuce.grow(c, random, false)
      c.turned('plain', [0, 0], [[0.05, -0.12], [0.08, 0.02]], '#a9593c', 6)
    }, pots, random)
  }
  for (const z of [v - 3, v + 3]) clay.ball('lit', [u, y + high - 0.3, z], [0.1, 0.1, 0.1], '#fff0d4', 8)
  clay.raise(to, 'own tunnel things', detail.shadows ? {} : { casts: false })
}
