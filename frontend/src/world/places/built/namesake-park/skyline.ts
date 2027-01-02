import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { seen } from './measures'
import { board, many, placed, type Put } from './parts'

// What everybody knows: the cathedral, black with age, the hill of tombs beside it, and the steeples of the old town. All are drawn for an
// eye six hundred metres off.

export const CATHEDRAL = seen(623, 25)
export const TOMBS = seen(660, 48)
export const TOLLHOUSE = seen(330, 252)
const [STONE, DARK, GREEN, GLASS] = ['#5f5a53', '#4b4742', '#6f9c8b', '#1d1f22']
/** Degrees that the cathedral's length, which runs from west to east, is turned from u. */
const ALONG = 15 * Math.PI / 180

/** A tall window with a pointed head, a little before a wall. `way` is the way along the wall, and the way it faces. */
function lancet(k: Kit, put: Put, [x, y, z]: Point, wide: number, high: number, side: 'x' | 'z', way: number) {
  const at = (along: number, up: number): Point => (side === 'x' ? put(x + along * way, y + up, z) : put(x, y + up, z - along * way))
  const [w, s] = [wide / 2, high - wide * 0.9]
  k.quad('lead', at(-w, 0), at(w, 0), at(w, s), at(-w, s), GLASS)
  k.tri('lead', at(-w, s), at(w, s), at(0, high), GLASS)
}

/** A roof with a ridge along x, between two gables. */
function ridge(k: Kit, put: Put, x0: number, x1: number, half: number, foot: number, top: number, colour: string, gable = true) {
  const e = 0.5
  k.quad('seamed', put(x0, foot, half + e), put(x1, foot, half + e), put(x1, top, 0), put(x0, top, 0), colour)
  k.quad('seamed', put(x1, foot, -half - e), put(x0, foot, -half - e), put(x0, top, 0), put(x1, top, 0), colour)
  if (!gable) return
  k.tri('ashlar', put(x1, foot - 0.3, half), put(x1, foot - 0.3, -half), put(x1, top + 0.3, 0), STONE)
  k.tri('ashlar', put(x0, foot - 0.3, -half), put(x0, foot - 0.3, half), put(x0, top + 0.3, 0), STONE)
}

/** A small stone spike on a corner. */
function pinnacle(k: Kit, put: Put, x: number, z: number, y: number, high: number, r: number) {
  for (let i = 0; i < 4; i++) {
    const c = ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([a, b]) => put(x + a * r, y, z + b * r))
    k.tri('ashlar', c[i], c[(i + 1) % 4], put(x, y + high, z), DARK)
  }
}

/** Glasgow's cathedral: a long low church of blackened stone under green roofs, and over its middle one tower with a steep spire. */
function cathedral({ k, at, whole }: Work) {
  const y = at(...CATHEDRAL)
  const put = placed(CATHEDRAL, y, ALONG)
  k.group = 'own cathedral'
  const HALF = 44
  const [AISLE, NAVE] = [10, 4.9]
  board(k, 'ashlar', put, [-HALF, -8, -AISLE], [HALF, 11.5, AISLE], STONE, 'b')
  board(k, 'ashlar', put, [-HALF, 11, -NAVE], [HALF, 20.5, NAVE], STONE, 'b')
  ridge(k, put, -HALF, HALF, NAVE, 20.4, 27.4, GREEN)
  for (const side of [-1, 1]) { // the lean roofs of the aisles
    const [a, b] = side > 0 ? [-HALF, HALF] : [HALF, -HALF]
    k.quad('seamed', put(a, 11.4, side * (AISLE + 0.4)), put(b, 11.4, side * (AISLE + 0.4)), put(b, 15, side * NAVE), put(a, 15, side * NAVE), '#6a7f76')
  }
  // arms that hardly stand out, as high as the nave
  board(k, 'ashlar', put, [-6, -8, -AISLE - 1.4], [6, 20.5, AISLE + 1.4], STONE, 'b')
  const across = placed(CATHEDRAL, y, ALONG + Math.PI / 2)
  ridge(k, across, -AISLE - 1.4, AISLE + 1.4, 6, 20.4, 27, GREEN)
  for (const side of [1, -1]) for (const x of [-3, 0, 3]) lancet(k, put, [x, x ? 11 : 10.4, side * (AISLE + 1.5)], 1.7, x ? 7.4 : 9, 'x', side)
  // a buttress and two windows for every bay
  const N = whole ? 8 : 5
  for (const from of [-HALF, 7.2]) for (let i = 0; i < N; i++) {
    const bay = (HALF - 7.2) / N
    const x = from + bay * (i + 0.5)
    for (const side of whole ? [1, -1] : [1]) {
      const z = side * (AISLE + 0.06)
      lancet(k, put, [x, 3.4, z], 1.9, 6.2, 'x', side)
      for (const d of [-1, 1]) lancet(k, put, [x + d * bay * 0.24, 15.6, side * (NAVE + 0.06)], 1.05, 4.2, 'x', side)
      const [z0, z1] = side > 0 ? [AISLE, AISLE + 1.3] : [-AISLE - 1.3, -AISLE]
      board(k, 'ashlar', put, [x - bay / 2 - 0.5, -8, z0], [x - bay / 2 + 0.5, 11, z1], DARK, 'b')
      pinnacle(k, put, x - bay / 2, side * (AISLE + 0.65), 11, 2.6, 0.55)
    }
  }
  for (const side of whole ? [1, -1] : [1]) for (const from of [-HALF, 6]) board(k, 'ashlar', put, [from, 11.3, side > 0 ? AISLE - 0.3 : -AISLE - 0.15], [from + HALF - 6, 12.1, side > 0 ? AISLE + 0.15 : -AISLE + 0.3], DARK) // its parapet
  // the west front: three tall windows over a door
  for (const z of [-2.6, 0, 2.6]) lancet(k, put, [-HALF - 0.08, 9, z], 1.8, z ? 9 : 10.6, 'z', -1)
  lancet(k, put, [-HALF - 0.08, 0, 0], 3.4, 6.4, 'z', -1)
  for (const z of [-7.4, 7.4]) lancet(k, put, [-HALF - 0.08, 4, z], 1.6, 6, 'z', -1)
  for (const [x, z] of [[-HALF, -NAVE], [-HALF, NAVE], [HALF, NAVE], [HALF, -NAVE]]) {
    board(k, 'ashlar', put, [x - 0.8, 11, z - 0.8], [x + 0.8, 22.5, z + 0.8], DARK, 'b')
    pinnacle(k, put, x, z, 22.5, 4.4, 0.8)
  }
  // the tower
  const T = 4.9
  board(k, 'ashlar', put, [-T, 20, -T], [T, 37, T], STONE, 'b')
  for (const side of [1, -1]) for (const d of [-2.9, -0.98, 0.98, 2.9]) {
    lancet(k, put, [d, 28.6, side * (T + 0.07)], 1.15, 6.2, 'x', side)
    lancet(k, put, [side * (T + 0.07), 28.6, d], 1.15, 6.2, 'z', side)
  }
  board(k, 'ashlar', put, [-T - 0.35, 36.2, -T - 0.35], [T + 0.35, 37.9, T + 0.35], DARK)
  for (const x of [-T, T]) for (const z of [-T, T]) pinnacle(k, put, x, z, 37.9, 5.4, 0.85)
  // the spire, eight-sided, with two rings of stone and small gabled windows at its foot
  const [u, v] = CATHEDRAL
  const sides = 8
  k.lathe('ashlar', u, v, [[4.4, y + 37.7], [2.98, y + 47.4]], '#67615a', sides)
  k.lathe('ashlar', u, v, [[2.98, y + 47.4], [3.35, y + 47.7], [3.3, y + 48.9], [2.76, y + 49.1]], DARK, sides)
  k.lathe('ashlar', u, v, [[2.76, y + 49.1], [1.62, y + 57]], '#67615a', sides)
  k.lathe('ashlar', u, v, [[1.62, y + 57], [1.95, y + 57.3], [1.9, y + 58.2], [1.44, y + 58.4]], DARK, sides)
  k.lathe('ashlar', u, v, [[1.44, y + 58.4], [0.12, y + 67.4], [0, y + 68.6]], '#67615a', sides)
  for (const [x, z, side, way] of [[0, 4.35, 'x', 1], [0, -4.35, 'x', -1], [4.35, 0, 'z', 1], [-4.35, 0, 'z', -1]] as const) {
    const [sx, sz] = side === 'x' ? [1.1, 0.7] : [0.7, 1.1]
    board(k, 'ashlar', put, [x - sx, 37.8, z - sz], [x + sx, 41.4, z + sz], STONE)
    pinnacle(k, put, x, z, 41.4, 2.8, 1.2)
    lancet(k, put, [side === 'x' ? x : x + way * 0.76, 38.4, side === 'x' ? z + way * 0.76 : z], 0.9, 2.9, side, way)
  }
  // the old infirmary behind it, as dark as the church and a good deal larger
  const back = placed(seen(742, 21.5), y, ALONG)
  board(k, 'ashlar', back, [-58, -6, -9], [52, 27, 9], '#575049', 'b')
  for (const x of [-58, -20, 16, 52]) {
    board(k, 'ashlar', back, [x - 6, -6, -11], [x + 6, 33, 11], '#504a44', 'b')
    const c = ([[7, 12], [7, -12], [-7, -12], [-7, 12]] as const).map(([a, b]) => back(x + a, 33, b))
    for (let i = 0; i < 4; i++) k.tri('slate', c[i], c[(i + 1) % 4], back(x, 41, 0), '#4c5157')
  }
  ridge(k, back, -52, 46, 9, 27, 33, '#4c5157', false)
  if (whole) for (let f = 0; f < 6; f++) for (let x = -54; x < 50; x += 5) k.quad('panes', back(x - 0.9, 1.5 + f * 4.2, 9.1), back(x + 0.9, 1.5 + f * 4.2, 9.1), back(x + 0.9, 4 + f * 4.2, 9.1), back(x - 0.9, 4 + f * 4.2, 9.1), (x * 7 + f * 13) % 5 ? '#3a4046' : '#c8935a')
}

/** The Necropolis: a green hill crowded with obelisks, urns on columns and small temples, and the tall column of the reformer in their midst. */
function tombs(work: Work) {
  const { k, at, plant, whole, detail } = work
  const random = chance(1833)
  const [U, V] = TOMBS
  const kinds: Stand[][] = [[], [], [], []]
  const n = whole ? 300 : detail.shadows ? 200 : 90
  for (let i = 0; i < n; i++) {
    const [a, r] = [i * 2.39996, Math.sqrt((i + 0.5) / n)]
    const [u, v] = [U + Math.sin(a) * r * 128 + (random() - 0.5) * 9, V + Math.cos(a) * r * 92 + (random() - 0.5) * 9]
    const crest = r < 0.55 ? 1 : 0.62
    const sort = random()
    const size = (0.45 + random() ** 2 * 1.15) * crest * (whole ? 1 : 1.15)
    kinds[sort < 0.5 ? 0 : sort < 0.72 ? 1 : sort < 0.84 ? 2 : 3].push({ at: [u, at(u, v) - 0.6, v], turn: random() * 1.5, size: [size * 1.15, size, size * 1.15] })
  }
  const about = { casts: false }
  many(work, 'own tombs obelisks', (s) => {
    s.box('ashlar', [-0.95, 0, -0.95], [0.95, 2.1, 0.95], '#7d766b')
    const ring = (r: number, y: number) => ([[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]] as const)
    const [low, high] = [ring(0.58, 2.1), ring(0.36, 8.2)]
    for (let i = 0; i < 4; i++) {
      s.quad('ashlar', low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i], '#867e72')
      s.tri('ashlar', high[i], high[(i + 1) % 4], [0, 9, 0], '#867e72')
    }
  }, kinds[0], about)
  many(work, 'own tombs urns', (s) => {
    s.box('ashlar', [-0.9, 0, -0.9], [0.9, 1.9, 0.9], '#6f685e')
    s.lathe('ashlar', 0, 0, [[0.42, 1.9], [0.36, 6.1], [0.7, 6.4], [0.7, 6.7], [0.22, 6.8], [0.6, 7.6], [0, 8.1]], '#8b8376', 6)
  }, kinds[1], about)
  many(work, 'own tombs temples', (s) => {
    s.box('ashlar', [-2.3, 0, -1.9], [2.3, 1, 1.9], '#6f685e')
    s.box('ashlar', [-1.5, 1, -1.5], [1.5, 4.6, 1], '#3f3b36')
    for (const x of [-1.9, -0.65, 0.65, 1.9]) s.box('ashlar', [x - 0.22, 1, 1.2], [x + 0.22, 4.6, 1.64], '#90887a')
    s.box('ashlar', [-2.3, 4.6, -1.9], [2.3, 5.5, 1.9], '#857d70', '')
    s.tri('ashlar', [-2.5, 5.5, 1.9], [2.5, 5.5, 1.9], [0, 7.1, 1.9], '#857d70')
    s.tri('ashlar', [2.5, 5.5, -1.9], [-2.5, 5.5, -1.9], [0, 7.1, -1.9], '#857d70')
    s.quad('ashlar', [2.5, 5.5, 1.9], [2.5, 5.5, -1.9], [0, 7.1, -1.9], [0, 7.1, 1.9], '#6a645a')
    s.quad('ashlar', [-2.5, 5.5, -1.9], [-2.5, 5.5, 1.9], [0, 7.1, 1.9], [0, 7.1, -1.9], '#6a645a')
  }, kinds[2], about)
  many(work, 'own tombs domes', (s) => {
    const profile = [[2.2, 0], [2.2, 0.9], [1.6, 0.9], [1.6, 4.4], [2, 4.6], [2, 5.1], [1.5, 5.2], [1.35, 6.3], [0.8, 7.2], [0, 7.6]] as const
    s.lathe('ashlar', 0, 0, whole ? profile : profile.filter((_, i) => [0, 3, 5, 7, 9].includes(i)), '#7c7468', whole ? 8 : 5)
  }, kinds[3], about)
  // the reformer, on a column of his own
  const y = at(U, V)
  k.group = 'own tall column'
  k.box('ashlar', [U - 2.3, y - 1, V - 2.3], [U + 2.3, y + 4.4, V + 2.3], '#7a7368')
  k.lathe('ashlar', U, V, [[1.5, y + 4.4], [1.15, y + 5.2], [0.98, y + 15.6], [1.6, y + 16.3], [1.6, y + 17]], '#857d71', whole ? 12 : 7)
  k.lathe('ashlar', U, V, [[0.75, y + 17], [0.85, y + 17.4], [0.5, y + 19.6], [0.62, y + 20.3], [0.3, y + 20.8], [0.3, y + 21.4], [0, y + 21.6]], '#5d574f', 6)
  // trees along its foot and a few on its back
  plant('broad', Array.from({ length: whole ? 46 : 24 }, (_, i) => {
    const a = i / (whole ? 46 : 24) * 6.2832
    const r = i % 3 ? 1.06 + random() * 0.12 : 0.35 + random() * 0.5
    return { at: [U + Math.sin(a) * 138 * r, V + Math.cos(a) * 100 * r] as const, high: (i % 3 ? 8 : 6) + random() * 4 }
  }), 0)
}

/** The steeple of the old toll-house at the cross: a square tower of seven stages, with an open crown of stone. */
function steeple({ k, at, whole }: Work) {
  const y = at(...TOLLHOUSE)
  const put = placed(TOLLHOUSE, y, 0.15)
  k.group = 'own steeple'
  const T = 3.5
  board(k, 'ashlar', put, [-T, -3, -T], [T, 29, T], '#8d7a60', 'b')
  for (let i = 1; i <= 7; i++) {
    board(k, 'ashlar', put, [-T - 0.25, i * 4.1, -T - 0.25], [T + 0.25, i * 4.1 + 0.4, T + 0.25], '#a08b6d')
    for (const side of [1, -1]) {
      k.quad('lead', put(-0.8 * side, i * 4.1 - 3, side * (T + 0.05)), put(0.8 * side, i * 4.1 - 3, side * (T + 0.05)), put(0.8 * side, i * 4.1 - 0.8, side * (T + 0.05)), put(-0.8 * side, i * 4.1 - 0.8, side * (T + 0.05)), GLASS)
      k.quad('lead', put(side * (T + 0.05), i * 4.1 - 3, 0.8 * side), put(side * (T + 0.05), i * 4.1 - 3, -0.8 * side), put(side * (T + 0.05), i * 4.1 - 0.8, -0.8 * side), put(side * (T + 0.05), i * 4.1 - 0.8, 0.8 * side), GLASS)
    }
  }
  for (const [x, z] of [[0, T + 0.1], [0, -T - 0.1], [T + 0.1, 0], [-T - 0.1, 0]]) board(k, 'gilt', put, [x - (z ? 1.3 : 0.06), 24.6, z - (x ? 1.3 : 0.06)], [x + (z ? 1.3 : 0.06), 27.2, z + (x ? 1.3 : 0.06)], '#b9964a')
  for (const x of [-T, T]) for (const z of [-T, T]) {
    pinnacle(k, put, x, z, 29, 3.6, 0.5)
    const steps = whole ? 6 : 3
    for (let i = 0; i < steps; i++) { // the ribs of its crown lean in and carry a lantern
      const on = (t: number, out: number): Point => put(x * (1 - t * 0.86) + out, 29 + Math.sin(t * Math.PI / 2) * 5, z * (1 - t * 0.86))
      const [t0, t1] = [i / steps, (i + 1) / steps]
      for (const way of [1, -1]) k.quad('ashlar', on(t0, -0.35 * way), on(t0, 0.35 * way), on(t1, 0.35 * way), on(t1, -0.35 * way), '#a08b6d')
    }
  }
  board(k, 'ashlar', put, [-0.7, 33.4, -0.7], [0.7, 35.4, 0.7], '#a08b6d')
  pinnacle(k, put, 0, 0, 35.4, 3.6, 0.8)
}

/** Church spires and a few tall blocks over the roofs of the city in the west, and the blocks of the far side. */
function west({ k, at, whole }: Work) {
  k.group = 'own far city'
  const random = chance(5)
  for (let i = 0; i < 8; i++) { // ours, spread along a bow from the south-west to the north-west
    const [metres, compass, high] = [540 + random() * 420, 206 + i * 17 + random() * 8, 44 + random() * 16]
    const spot = seen(metres, compass)
    const y = at(...spot)
    const put = placed(spot, y, compass)
    board(k, 'ashlar', put, [-3.4, -4, -3.4], [3.4, high * 0.5, 3.4], '#7b6a59', 'b')
    k.lathe('ashlar', spot[0], spot[1], [[3.5, y + high * 0.5], [0, y + high]], '#6d6056', 8)
    for (const x of [-3, 3]) for (const z of [-3, 3]) pinnacle(k, put, x, z, high * 0.5, 4.5, 0.6)
    board(k, 'ashlar', put, [-7, -4, -24], [7, high * 0.24, -3], '#7b6a59', 'b')
    ridge(k, placed(spot, y, compass + Math.PI / 2), 3, 24, 7, high * 0.24, high * 0.24 + 6, '#575c63')
  }
  const blocks: [number, number, number, number][] = [[700, 303, 62, 26], [760, 318, 70, 22], [690, 334, 56, 30], [880, 322, 58, 34]]
  for (const [metres, compass, high, wide] of blocks) {
    const spot = seen(metres, compass)
    const put = placed(spot, at(...spot), 0.2)
    const tone = ['#8f9498', '#a39a8c', '#7f8a92'][Math.round(high) % 3]
    board(k, 'concrete', put, [-wide / 2, -4, -8], [wide / 2, high, 8], tone, 'b')
    for (let y = 4; y < high - 3; y += whole ? 3.6 : 7.2) k.quad('panes', put(-wide / 2 + 1, y, 8.1), put(wide / 2 - 1, y, 8.1), put(wide / 2 - 1, y + 1.9, 8.1), put(-wide / 2 + 1, y + 1.9, 8.1), (y * 10 | 0) % 3 ? '#4b5860' : '#a98a63')
  }
}

export function skyline(work: Work) {
  cathedral(work)
  tombs(work)
  steeple(work)
  west(work)
}
export const KNOWN: readonly { at: Spot; within: number }[] = [
  { at: CATHEDRAL, within: 58 }, { at: seen(742, 21.5), within: 62 }, { at: TOLLHOUSE, within: 14 },
]
