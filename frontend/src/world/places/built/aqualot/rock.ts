import { arch } from '../../kit/building/classical'
import type { Point, Spot } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { type Crown, grove } from './groves'
import { noise } from './land'
import { atMuseum, bearing, fromRock, MUSEUM, onRock, ROCK, rockHalf } from './measures'
import { shell } from './skin'
import { block, SHAPES } from './town'

const { top: TOP, long: LONG } = ROCK
/** The corners of a box that lies along the Rock, clockwise from above. */
const lot = (a0: number, o0: number, a1: number, o1: number): Spot[] => [onRock(a0, o0), onRock(a1, o0), onRock(a1, o1), onRock(a0, o1)]
function box({ k }: Work, finish: string, ring: readonly Spot[], y0: number, y1: number, colour: string, roof = colour, roofing = finish) {
  shell(k, finish, ring, [[0, y0], [0, y1]], colour)
  k.cap(roofing, ring, y1, roof)
}

function cliff({ k, whole }: Work) {
  const [n, rows] = whole ? [150, 12] : [64, 6]
  const around = Array.from({ length: n }, (_, i): Spot => {
    const a = i / n * Math.PI * 2
    const along = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * LONG * 0.999
    return [along, Math.sign(Math.sin(a)) * rockHalf(along)]
  })
  const grid = Array.from({ length: n }, (_, i) => Array.from({ length: rows + 1 }, (_, j): Point => {
    const [a, o] = around[i]
    const t = j / rows
    const long = Math.hypot(a / 2.2, o) || 1
    const run = i / n * 46
    // tall ribs and gullies, ledges here and there, and a skirt of fallen stone at its foot
    const rough = (noise(run, t * 1.2) - 0.5) * 17 + (noise(run * 2.7, t * 3 + 9) - 0.5) * 8 + (noise(run * 0.6 + 4, t * 7) - 0.5) * 5
    const out = (j === rows ? 0.3 : 1) * rough + 60 * Math.max(0, 0.26 - t) ** 1.4 - 3
    const [u, v] = onRock(a + a / 2.2 / long * out, o + o / long * out)
    return [u, j ? t * TOP + (noise(run * 1.3, j + 20) - 0.5) * (j === rows ? 1 : 3) : -5, v]
  }))
  const normal = (i: number, j: number): Point => {
    const [a, b, c, d] = [grid[(i + n - 1) % n][j], grid[(i + 1) % n][j], grid[i][Math.max(0, j - 1)], grid[i][Math.min(rows, j + 1)]]
    const [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]]
    const m = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]]
    const size = Math.hypot(...m)
    return [m[0] / size, m[1] / size, m[2] / size]
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const m = (i + 1) % n
    k.quad('cliff', grid[m][j], grid[i][j], grid[i][j + 1], grid[m][j + 1], '#c3b89f', [[(i + 1) * 7, j * 5], [i * 7, j * 5], [i * 7, j * 5 + 5], [(i + 1) * 7, j * 5 + 5]], [normal(m, j), normal(i, j), normal(i, j + 1), normal(m, j + 1)])
  }
  k.cap('painted', grid.map((column): Spot => [column[rows][0], column[rows][2]]), TOP - 0.3, '#85805f')
  return grid
}

/** The Oceanographic Museum: a blind base that grows out of the cliff, two storeys of round arches, and a raised middle with columns. */
function museum(work: Work) {
  const { k, whole } = work
  const { half, foot, floor } = MUSEUM
  const lot = (a0: number, o0: number, a1: number, o1: number): Spot[] => [atMuseum(a0, o0), atMuseum(a1, o0), atMuseum(a1, o1), atMuseum(a0, o1)]
  const STONE = '#dccfb2'
  const [cornice, high] = [floor + 21.5, floor + 27]
  const lower: Spot[] = lot(-half, -26, half, 0)
  shell(k, 'ashlar', lower, [[3.2, foot], [1.2, foot + 22], [0.4, floor - 1.2], [1.1, floor - 1], [1.1, floor - 0.2], [0, floor], [0, cornice - 1.4], [1, cornice - 0.9], [1, cornice - 0.2], [0.2, cornice], [0.2, cornice + 1.3], [-0.3, cornice + 1.3], [-0.3, cornice + 0.3]], STONE)
  k.cap('painted', lower, cornice + 0.35, '#b7ad98')
  const middle = lot(-13, -28, 13, 2.4)
  shell(k, 'ashlar', middle, [[2, foot], [0.6, floor - 1], [0, floor], [0, high - 1.8], [1.2, high - 1.2], [1.2, high - 0.3], [0.2, high], [0.2, high + 1.2], [-0.3, high + 1.2], [-0.3, high + 0.2]], STONE)
  k.cap('painted', middle, high + 0.25, '#b7ad98')
  // the sea is on its outside: along the Rock from its tip back to the land
  const front = wall(atMuseum(half, 0), atMuseum(-half, 0))
  const centre = wall(atMuseum(13, 2.4), atMuseum(-13, 2.4))
  const bays = whole ? 7 : 4
  const wide = 37 / bays
  for (const side of [0, 63]) for (let i = 0; i < bays; i++) {
    const s = side + (i + 0.5) * wide
    for (const [f, spring, w] of [[floor + 1.2, floor + 6.4, 0.56], [floor + 11, floor + 16.2, 0.56]] as const) arch(k, front, { s, w: wide * w, foot: f, spring, colour: STONE, finish: 'ashlar', deep: '#3a2d22', out: 0.02 })
    if (whole) {
      k.block('ashlar', front, s - wide / 2 - 0.35, s - wide / 2 + 0.35, floor, cornice - 1.4, 0, 0.7, STONE)
      k.face('strip', front, s - wide * 0.18, s + wide * 0.18, floor + 1.4, floor + 6, 0.06, '#8a5f34')
      // buttresses of the blind base, with arches between them
      k.block('ashlar', front, s - wide / 2 - 0.9, s - wide / 2 + 0.9, foot, floor - 2, 0, 2.4, '#d0c3a6')
    }
  }
  // its end, which looks along the shore
  const end = wall(atMuseum(half, -26), atMuseum(half, 0))
  for (const s of [5, 13, 21]) for (const f of [floor + 1.2, floor + 11]) arch(k, end, { s, w: 3.4, foot: f, spring: f + 5.2, colour: STONE, finish: 'ashlar', deep: '#3a2d22', out: 0.02 })
  for (const s of [5, 13, 21]) arch(k, centre, { s, w: 4.4, foot: floor + 1, spring: floor + 7.5, colour: STONE, finish: 'ashlar', deep: '#3a2d22', out: 0.02 })
  k.face('painted', centre, 2.2, 23.8, floor + 12, high - 3, 0.05, '#6b5a47')
  for (let i = 0; i < 7; i++) {
    const [u, v] = centre.spot(2.4 + i * 3.53, 0.9)
    k.lathe('ashlar', u, v, [[0.75, floor + 11.5], [0.6, floor + 12.4], [0.52, high - 3], [0.8, high - 2]], '#e2d7bd', whole ? 10 : 5)
  }
  k.block('ashlar', centre, 0.4, 25.6, floor + 10.6, floor + 11.5, 0, 1.9, STONE)
  k.block('ashlar', centre, 0.4, 25.6, high - 2, high - 1, 0, 1.9, STONE)
}

/** The low roofs of the old town, the white front of the cathedral, and the palace with its tower. */
function oldTown(work: Work) {
  const { k, to, whole } = work
  const random = chance(1215)
  const [pu, pv] = fromRock(...bearing(258, 1100))
  const stands: Stand[] = []
  const gap = whole ? 17 : 25
  for (let a = -LONG * 0.86; a < LONG * 0.55; a += gap) for (let o = -rockHalf(a) + 15; o < rockHalf(a) - 15; o += gap * 0.9) {
    if (Math.hypot(a - pu, o - pv) < 62 || (Math.abs(a + 42) < 34 && Math.abs(o - 70) < 26) || (Math.abs(a - MUSEUM.along) < 66 && o > MUSEUM.out - 62) || random() < 0.16) continue
    stands.push(block(() => TOP, onRock(a + random() * 4, o + random() * 4), -ROCK.way * Math.PI / 180 + (random() < 0.3 ? Math.PI / 2 : 0) + (random() - 0.5) * 0.1, [12 + random() * 6, 9 + random() * 7, 9 + random() * 4], ['#d6b892', '#d9c39f', '#cf9f7c', '#ddd0b8'][Math.floor(random() * 4)]))
  }
  to.crowd(to.shape('town house', SHAPES.house), stands, { name: 'town on the rock', frame: 'building', finish: 'blocks' })
  // the cathedral
  const WHITE = '#e2dccf'
  box(work, 'ashlar', lot(-72, 62, -16, 82), TOP, TOP + 17, WHITE, '#9a948a', 'lead')
  box(work, 'ashlar', lot(-52, 52, -38, 92), TOP, TOP + 18, WHITE, '#9a948a', 'lead')
  box(work, 'ashlar', lot(-17, 60, -12, 84), TOP, TOP + 21, WHITE)
  for (const o of [60, 79]) {
    box(work, 'ashlar', lot(-18, o, -12.5, o + 5), TOP, TOP + 29, WHITE)
    const [u, v] = onRock(-15.2, o + 2.5)
    k.lathe('ashlar', u, v, [[3.6, TOP + 29], [0, TOP + 34]], WHITE, 4)
  }
  // the palace: three long wings, and a crenellated tower
  const CREAM = '#d9c6a0'
  const at = (a0: number, o0: number, a1: number, o1: number) => lot(pu + a0, pv + o0, pu + a1, pv + o1)
  box(work, 'stucco', at(-40, -40, 22, -26), TOP, TOP + 17, CREAM, '#a8664a', 'pantile')
  box(work, 'stucco', at(10, -40, 24, 30), TOP, TOP + 17, CREAM, '#a8664a', 'pantile')
  box(work, 'stucco', at(-40, 18, 22, 30), TOP, TOP + 14, CREAM, '#a8664a', 'pantile')
  for (const [a, o, r, high] of [[18, -34, 6, 33], [17, 22, 5, 25]] as const) {
    box(work, 'stucco', at(a - r, o - r, a + r, o + r), TOP, TOP + high, CREAM)
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const along = -r + (i + 0.5) * r / 2
      box(work, 'stucco', i % 2 ? at(a + along - 0.9, o + s * (r - 0.5) - 0.5, a + along + 0.9, o + s * (r - 0.5) + 0.5) : at(a + s * (r - 0.5) - 0.5, o + along - 0.9, a + s * (r - 0.5) + 0.5, o + along + 0.9), TOP + high, TOP + high + 1.8, CREAM)
    }
  }
}

/** Woods at its foot, and the gardens along its edge, either side of the museum. */
function woods(work: Work, face: readonly (readonly Point[])[]) {
  const random = chance(77)
  const trees: Crown[] = []
  const beforeTheMuseum = (u: number, v: number) => { const [a, o] = fromRock(u, v); return Math.abs(a - MUSEUM.along) < 62 && o > 0 }
  face.forEach((column, i) => {
    const next = face[(i + 1) % face.length]
    const at = (row: number, t: number) => [0, 1, 2].map((n) => (column[Math.floor(row)][n] + (next[Math.floor(row)][n] - column[Math.floor(row)][n]) * t) * (1 - row % 1) + (column[Math.ceil(row)][n] + (next[Math.ceil(row)][n] - column[Math.ceil(row)][n]) * t) * (row % 1))
    const rows = column.length - 1
    for (let s = 0; s < (work.whole ? 4 : 9); s++) {
      const row = (0.07 + random() ** 1.5 * 0.17) * rows
      const [u, y, v] = at(row, random())
      if (y < 1.5 || beforeTheMuseum(u, v) || noise(u / 60, v / 60) < 0.34) continue
      trees.push({ at: [u, v], y: y - 1, high: 4 + random() * 5, kind: random() < 0.3 ? 'pine' : random() < 0.1 ? 'spire' : 'grove' })
    }
  })
  for (let i = 0; i < 260; i++) {
    const a = random() < 0.5 ? 182 + random() * 140 : 50 - random() * 350
    const [u, v] = onRock(a, rockHalf(a) - 7 - random() * 15)
    trees.push({ at: [u, v], y: TOP - 0.4, high: 4 + random() * 6, kind: random() < 0.24 ? 'pine' : random() < 0.1 ? 'spire' : 'grove' })
  }
  grove(work, trees, 'trees of the rock')
}

export function rock(work: Work) {
  work.k.group = 'the rock'
  const face = cliff(work)
  museum(work)
  oldTown(work)
  woods(work, face)
}
