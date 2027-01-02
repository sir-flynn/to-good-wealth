import { Color, ConeGeometry } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import type { Finesse } from '../../kit/plants/crowns'
import { grow } from '../../kit/plants/kinds'
import { BOUGH, COLUMNS, ROWS, THICK } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import { type Shape, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { shapesOf } from './build'
import { glows } from './castle'
import { beside, clear, onPath, upright } from './land'
import { CHALETS, offLane } from './lanes'
import { bearingOf, CHURCH, COURT, EYE, HALL, PAD, PAD_WIDE, TALL, way } from './measures'
import { smooth } from '../../kit/noise'
import { noise } from './noise'
import { BANKS, courseOf } from './river'

export type Top = (u: number, v: number) => number

/** A conifer with snow on the upper side of its boughs: every spray of needles has a second, white one that lies on it. */
function laden(kind: 'fir' | 'spruce', fine: Finesse, much: number): Shape {
  const { attributes: { position, normal, color, uv } } = grow(kind, fine)
  const all = [position, normal, color, uv].map(({ array }) => Array.from(array))
  const random = chance(77)
  const many = position.array.length / 3
  // far off its dark core shows between the boughs, and the snow on it with it
  if (fine === 0) for (let n = 0; n < many; n++) for (let c = 0; c < 3; c++) all[2][n * 3 + c] = color.array[n * 3 + c] * 0.72 + [0.1, 0.125, 0.16][c]
  for (let i = 0; i + 5 < many; i += 6) {
    const cell = Math.floor(uv.array[i * 2] * COLUMNS) + Math.floor((1 - (uv.array[i * 2 + 1] + uv.array[i * 2 + 5]) / 2) * ROWS) * COLUMNS
    if (cell !== BOUGH && kind === 'fir') {
      i -= 3 // a face of its dark core or its stem
      continue
    }
    if (random() > much) continue
    const white = (fine === 0 ? 1.7 : 1.35) + random() * 0.5
    for (let n = i; n < i + 6; n++) {
      const [x, y, z] = [0, 1, 2].map((k) => position.array[n * 3 + k])
      all[0].push(x * 0.93, y + 0.016 + 0.01 * random(), z * 0.93)
      all[1].push(normal.array[n * 3] * 0.6, normal.array[n * 3 + 1] + 0.5, normal.array[n * 3 + 2] * 0.6)
      all[2].push(white, white * 1.06, white * 1.2)
      all[3].push(uv.array[n * 2], uv.array[n * 2 + 1])
    }
  }
  return shapeOf({ position: values(all[0], 3), normal: values(all[1], 3), color: values(all[2], 3), uv: values(all[3], 2) })
}

/** A conifer for far away, in twenty faces: three skirts of boughs with uneven hems, white where the snow lies on them and dark above, under the next. */
function spire(much: number): Shape {
  const plant = new Plant()
  const random = chance(91)
  const [dark, white, tone] = [new Color('#1b2c28'), new Color(1.25, 1.36, 1.6), new Color()]
  const skirt = (foot: number, top: number, wide: number, sides: number) => {
    const cone = new ConeGeometry(wide, top - foot, sides, 1, true).translate(0, (foot + top) / 2, 0)
    const { position } = cone.attributes
    for (let i = 0; i < position.count; i++) if (position.getY(i) < foot + 0.01) {
      const own = i % sides
      const r = own % 2 ? 0.74 : 1.08
      position.setXYZ(i, position.getX(i) * r, foot + (own % 2 ? 0.34 : 0), position.getZ(i) * r)
    }
    cone.computeVertexNormals()
    plant.solid(cone, THICK, (p) => tone.copy(dark).lerp(white, much * (p.y < foot + 0.4 ? 0.34 + 0.3 * random() : p.y > 4.9 ? 0.7 : 0.06)))
  }
  skirt(0.35, 2.9, 1, 8)
  skirt(1.7, 4.1, 0.72, 7)
  skirt(3, 5, 0.44, 6)
  return plant.build(5)
}

/** The wood above the castle and to its left, single trees round the knoll, and more on every slope down to the village. */
export function trees({ to, at, detail }: Work, top: Top, village: (u: number, v: number) => number): Spot[] {
  const random = chance(1620)
  const { mouldings: whole, shadows } = detail
  const rings: { stands: Record<'fir' | 'larch', Stand[]>; fine: Finesse | 'spire' }[] = ([whole ? 2 : 1, whole ? 0 : 'sketch', 'spire', whole ? 1 : 0] as const).map((fine) => ({ fine, stands: { fir: [], larch: [] } }))
  const taken: Spot[] = []
  const most = whole ? [70, 240, 430, 0] : shadows ? [40, 120, 260, 0] : [20, 40, 110, 0]
  const put = (ring: number, u: number, v: number, high: number) => {
    const larch = random() < 0.16
    const own = ring
    if (!ring && [EYE, TALL, way(122, 92)].every(([a, b]) => Math.hypot(a - u, b - v) > 62)) ring = 3 // every spray only where somebody stands
    const light = 0.75 + random() * 0.4
    const wide = high * (larch ? 0.2 : 0.17 + random() * 0.05)
    rings[ring].stands[larch && ring !== 2 ? 'larch' : 'fir'].push({
      at: [u, top(u, v) - 0.25, v], turn: random() * 6.3, size: [wide, high, wide], colour: larch ? ring === 2 ? new Color(1.1 * light, 0.84 * light, 0.66 * light) : new Color(1.5 * light, 0.95 * light, 0.62 * light) : new Color(0.8 * light, 0.92 * light, 1.02 * light),
    })
    if (own === 0) taken.push([u, v])
  }
  const free = (u: number, v: number, apart: number) => !taken.some(([a, b]) => Math.hypot(a - u, b - v) < apart)
  // those that frame the picture, and single ones round the knoll
  const grove = (from: number, to_: number, far: number, n: number, high: number) => { for (let i = 0; i < n; i++) put(0, ...way(from + (to_ - from) * i / (n - 1), far + i * 7 % 4 * 4 - 5), high + i * 5 % 4 * 2 - 3) }
  grove(137, 169, 52, 6, 18)
  grove(240, 281, 60, 5, 15)
  put(0, ...way(317, 66), 11)
  put(0, ...way(104, 58), 22)
  for (const [turn, far, high] of [[-36.5, 46, 15], [-41, 54, 19], [-46, 40, 16], [-52, 60, 21], [41, 38, 12], [49, 52, 17], [56, 41, 15]] as const) {
    const spot = way(228.5 + turn, far, EYE)
    if (!upright(...spot, 3)) put(0, ...spot, high)
  }
  for (let tries = 0; tries < 30000 && rings.some(({ stands }, i) => (i ? stands.fir.length + stands.larch.length : taken.length) < most[i]); tries++) {
    const near = tries % 3
    const r = near === 0 ? 50 + random() * 80 : near === 1 ? 110 + random() * 190 : 300 + random() * 420
    const [u, v] = way(random() * 360, r)
    const bearing = bearingOf(u, v)
    const ring = r < 130 ? 0 : r < 300 ? 1 : 2
    const { fir, larch } = rings[ring].stands
    if ((ring ? fir.length + larch.length : taken.length) >= most[ring] || clear(u, v, 4)) continue
    const uphill = smooth(70, 100, bearing) * (1 - smooth(196, 214, bearing))
    const clump = noise(u / 34 + 9, v / 34)
    if (random() > uphill * smooth(0.3, 0.62, clump + 0.12 * smooth(60, 160, r)) + (r < 300 ? 0.02 : 0)) continue
    if (r < 130 && !free(u, v, 5.5)) continue
    put(ring, u, v, 11 + random() * 11)
  }
  // on the open slope and in the valley they stand in groups: old ones in the middle and their young round about
  const { near } = courseOf(at)
  for (let tries = 0, set = 0; tries < 900 && set < (whole ? 62 : shadows ? 30 : 15); tries++) {
    const [gu, gv] = way(random() * 360, 150 + random() ** 0.8 * 1050)
    const many = 2 + Math.floor(random() ** 1.6 * 9)
    const old = 10 + random() * 11
    const open = (u: number, v: number) => !clear(u, v, 5) && offLane(u, v) > 13 && near(u, v)[0] > BANKS + 2 && !CHALETS.some(({ at: [a, b] }) => Math.hypot(a - u, b - v) < 10) && Math.hypot(u - CHURCH[0], v - CHURCH[1]) > 30
    if (!open(gu, gv) || village(gu, gv) > 0.3 || top(gu, gv) > 260) continue
    set++
    for (let i = 0; i < many; i++) {
      const [turn, out] = [i * 2.4 + random(), Math.sqrt(i) * (3.4 + random() * 2.2)]
      const [u, v] = [gu + Math.sin(turn) * out, gv + Math.cos(turn) * out]
      if (open(u, v)) put(Math.hypot(u, v) < 300 ? 1 : 2, u, v, Math.max(2.6, old * (1 - 0.11 * out * random()) * (0.55 + random() * 0.5)))
    }
  }
  // the folds of land that hide the river are wooded to their tops
  for (let tries = 0, set = 0; tries < 2500 && set < (whole ? 90 : shadows ? 45 : 20); tries++) {
    const [u, v] = [CHURCH[0] - 430 + random() * 480, CHURCH[1] + 500 + random() * 300]
    if (courseOf(at).fold(u, v) < 13 || near(u, v)[0] < BANKS + 4) continue
    put(2, u, v, 9 + random() * 11)
    set++
  }
  // spruces and larches along the river, now close together and now far apart
  courseOf(at).spots.forEach(([a, b], i, all) => {
    const [c, d] = all[i + 1] ?? all[i - 1]
    const long = Math.hypot(c - a, d - b)
    for (const side of [-1, 1]) for (let n = 0; n < (whole ? 3 : 1); n++) {
      const [t, out] = [random(), side * (BANKS + 1.5 + random() * 9)]
      const [u, v] = [a + (c - a) * t - (d - b) / long * out, b + (d - b) * t + (c - a) / long * out]
      if (random() < 0.35 || offLane(u, v) < 7 || near(u, v)[0] < BANKS || CHALETS.some(({ at: [p, q] }) => Math.hypot(p - u, q - v) < 9)) continue
      put(2, u, v, 5 + random() * 11)
    }
  })
  // and in the gardens of the village, finer where one looks down on them
  const over = way(68, 165, CHURCH)
  CHALETS.forEach(({ at: [u, v], turn, size }, i) => {
    for (let n = 0; n < (whole ? 2 : i % 2); n++) {
      const a = turn + (random() < 0.5 ? 1 : -1) * (0.5 + random() * 1.9)
      const out = 10 + size + random() * 5
      const [x, z] = [u + Math.sin(a) * out, v + Math.cos(a) * out]
      if (random() < 0.25 || offLane(x, z) < 5.5 || near(x, z)[0] < BANKS || CHALETS.some(({ at: [p, q] }) => Math.hypot(p - x, q - z) < 8.5) || Math.hypot(x - CHURCH[0], z - CHURCH[1]) < 24) continue
      put(Math.hypot(x - over[0], z - over[1]) < 190 ? 1 : 2, x, z, 4.5 + random() ** 1.5 * 11)
    }
  })
  const young: Stand[] = [] // saplings half buried, alone and in threes
  for (let tries = 0; tries < 900 && young.length < (whole ? 90 : shadows ? 30 : 12); tries++) {
    const [u, v] = way(random() * 360, 34 + random() * 130)
    if (beside(PAD, way(45, 26, PAD), u, v)[0] < 16 || Math.hypot(u / 30, v / 24) < 1 || onPath(u, v)[0] < 5 || Math.hypot(u - EYE[0], v - EYE[1]) < 22 || upright(u, v) || noise(u / 21 + 4, v / 21) < 0.55) continue
    const high = 0.9 + random() ** 2 * 2.6
    young.push({ at: [u, top(u, v) - 0.35, v], turn: random() * 6.3, size: [high * 0.27, high, high * 0.27], colour: new Color(0.8, 0.9, 0.95) })
  }
  to.crowd(to.shape('snowy fir sapling', () => laden('fir', 'sketch', 1)), young, { name: 'own trees young', frame: 'building', finish: 'leaves', casts: whole, receives: true })
  rings.forEach(({ fine, stands }, ring) => {
    for (const [kind, list] of Object.entries(stands)) {
      const bare = kind === 'larch'
      to.crowd(to.shape(`snowy ${kind} ${fine}`, () => (fine === 'spire' ? spire(bare ? 0.45 : 1) : laden('fir', fine, fine === 0 ? (bare ? 0.8 : 1) : bare ? 0.3 : 0.72))), list, { name: `own trees ${kind}${ring}`, frame: 'building', finish: 'leaves', casts: ring === 0 || ring === 3, receives: ring !== 2, wood: true })
    }
  })
  return taken
}

/** Rock that comes through the snow on the steep sides of the knoll, and boulders about it. */
export function rocks({ to, detail }: Work, top: Top) {
  const random = chance(4478)
  const shape = (seed: number) => shapesOf((k) => {
    const [rows, round] = detail.mouldings ? [7, 12] : [4, 8]
    const at = (i: number, j: number): Point => {
      const a = (i % round) / round * Math.PI * 2
      const t = j / rows * Math.PI * 0.62
      const r = (0.7 + 0.38 * noise(Math.sin(a) * 1.9 + seed * 11, Math.cos(a) * 1.9 + t * 1.4 + seed) + 0.22 * noise((i % round) * 1.7 + seed * 5, j * 1.3)) * (1 - 0.2 * Math.abs(Math.sin(a * 2 + seed)))
      return [Math.sin(a) * Math.sin(t) * r * 1.15, Math.cos(t) * (0.8 + 0.3 * noise(i * 2.1 + seed, j)) * (j ? 1 : 0.85), Math.cos(a) * Math.sin(t) * r]
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < round; i++) {
      const [a, b, c, d] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      const draw = (p: Point, q: Point, r: Point) => k.tri('boulder', p, q, r, ['#9a958d', '#8f8a83', '#a39d94'][(i * 7 + j * 3) % 3])
      if (j) draw(a, b, c)
      if (j) draw(a, c, d)
      else draw(a, b, d)
    }
  })
  const stands: Stand[][] = [[], [], []]
  const put = (u: number, v: number, size: number, sink = 0.3) => stands[Math.floor(random() * 3)].push({ at: [u, top(u, v) - size * sink, v], turn: random() * 6.3, size: [size * (0.9 + random() * 0.7), size * (0.75 + random() * 0.6), size * (0.8 + random() * 0.6)] })
  const ring = (from: number, to_: number, n: number, out: number, large: number) => {
    for (let i = 0; i < n; i += detail.shadows ? 1 : 1.5) {
      const a = (from + (to_ - from) * (i + random() * 0.7) / n) * Math.PI / 180
      const r = 1 / Math.hypot(Math.sin(a) / (24 + out), Math.cos(a) / (17.5 + out))
      put(Math.sin(a) * r, Math.cos(a) * r, large * (0.3 + random() ** 1.7), 0.5)
    }
  }
  // not where the path comes down from the gate
  ring(194, 262, 17, 0.8, 2.6)
  ring(206, 250, 4, 6, 2.1)
  ring(92, 170, 20, 0.6, 2.7)
  ring(108, 150, 5, 5.5, 2.3)
  ring(-80, 90, 24, 1, 2.8)
  for (const [bearing, far, size] of [[28, 72, 1.5], [26.5, 74, 0.8], [62, 52, 1.7], [356, 72, 1.3], [340, 60, 1.9], [338, 63, 1], [80, 66, 2.2]] as const) put(...way(bearing, far), size, 0.42)
  stands.forEach((list, i) => shape(i + 1).forEach(({ finish, shape: each }) => to.crowd(to.shape(`crag ${i} ${finish}`, () => each), list, { name: `own rocks ${finish}`, frame: 'building', finish, casts: true, receives: true })))
}

/** The line of a skier who swings from side to side, every half metre or so, between spots of their way. */
function carved(spots: readonly Spot[], wide: number, long: number, aside: number, start: number): Spot[] {
  const line: Spot[] = []
  let run = start
  const on = (t: number, axis: 0 | 1) => { // one soft line through all the spots
    const x = t * (spots.length - 1)
    const i = Math.min(spots.length - 2, Math.floor(x))
    const f = x - i
    const [p, q, r, s] = [Math.max(0, i - 1), i, i + 1, Math.min(spots.length - 1, i + 2)].map((n) => spots[n][axis])
    return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))
  }
  const all = spots.slice(1).reduce((sum, [u, v], i) => sum + Math.hypot(u - spots[i][0], v - spots[i][1]), 0)
  const steps = Math.round(all / 0.6)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const [u, v, a, b] = [on(t, 0), on(t, 1), on(Math.min(1, t + 0.01), 0) - on(Math.max(0, t - 0.01), 0), on(Math.min(1, t + 0.01), 1) - on(Math.max(0, t - 0.01), 1)]
    const l = Math.hypot(a, b) || 1
    run += 0.6
    const out = aside + Math.sin(run / long * Math.PI * 2) * wide
    line.push([u - b / l * out, v + a / l * out])
  }
  return line
}

/** Fresh tracks: two skiers have come down from the gap in the wood, swinging side by side, and run out at the landing place. */
export function tracks({ to, detail }: Work, top: Top): Spot[][] {
  const lines: Spot[][] = []
  const ways: [Spot[], number][] = [
    [[way(118, 200), way(112, 135), way(98, 84), way(203, 80, EYE), way(214, 68, EYE), way(226, 68, EYE), [PAD[0] + 11.5, PAD[1] - 5]], 3.1],
    [[way(152, 230), way(158, 160), way(176, 104), way(212, 84), way(244, 96), way(262, 150)], 4],
  ]
  for (const [spots, wide] of ways) for (const side of [-1, 1]) {
    const line = carved(spots, wide, 26, side * 2.7, side * 0.9).filter((_, i) => i % (detail.mouldings ? 1 : detail.shadows ? 2 : 3) === 0)
    lines.push(line)
    const [position, normal, across, index]: number[][] = [[], [], [], []]
    line.forEach(([u, v], i) => {
      const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      const [a, b] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]
      for (const s of [-1, 0, 1]) {
        const [x, z] = [u + a * s * 0.8, v + b * s * 0.8]
        position.push(x, top(x, z) + 0.05, z)
        normal.push((top(x - 0.6, z) - top(x + 0.6, z)) / 1.2, 1, (top(x, z - 0.6) - top(x, z + 0.6)) / 1.2)
        across.push(s, Math.min(i, line.length - 1 - i) * (detail.mouldings ? 0.6 : 1.2), 0.8)
      }
      if (i) for (const s of [0, 1]) {
        const at = (i - 1) * 3 + s
        index.push(at, at + 3, at + 1, at + 1, at + 3, at + 4)
      }
    })
    for (let i = 0; i < index.length; i += 3) { // face up, whichever way the line runs
      const [p, q, r] = [0, 1, 2].map((n) => index[i + n] * 3)
      if ((position[q] - position[p]) * (position[r + 2] - position[p + 2]) - (position[q + 2] - position[p + 2]) * (position[r] - position[p]) > 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
    }
    to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), across: values(across, 3) }, index), { name: 'tracks', frame: 'building', finish: 'track', receives: true })
  }
  return lines
}

/** A ring of low lamps in the snow round the landing place. */
export function ring({ k }: Work, top: Top) {
  k.group = 'own landing lamps'
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2
    const [u, v] = [PAD[0] + Math.sin(a) * (PAD_WIDE + 0.5), PAD[1] + Math.cos(a) * (PAD_WIDE + 0.5)]
    const y = top(u, v)
    k.lathe('iron', u, v, [[0.1, y - 0.3], [0.1, y + 0.12], [0.07, y + 0.14]], '#3a3733', 6)
    k.lathe('ember', u, v, [[0.065, y + 0.14], [0.07, y + 0.26], [0, y + 0.31]], '#ff9a3c', 6)
    glows.push([u, y + 0.22, v, 0.6])
  }
}

/** Thin smoke that stands over the chimneys in the still air. */
export function smoke({ to, detail }: Work) {
  if (!detail.mouldings) return
  const [position, across]: number[][] = [[], []]
  const middle = (HALL.front + HALL.back) / 2 + 0.4
  for (const [u, v, y] of [[-9.6, middle, COURT + HALL.ridge + 3.6], [1.4, middle, COURT + HALL.ridge + 3.6], [8, 10.2, COURT + 32.6]] as const) for (const turn of [0.5, 2]) for (let i = 0; i < 10; i++) for (const [a, s] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
    const t = (i + a) / 10
    const wide = 0.5 + t * 2.4
    position.push(u + Math.cos(turn) * s * wide + t * t * 5 + Math.sin(t * 5) * 0.5, y + t * 17, v + Math.sin(turn) * s * wide + t * t * 2)
    across.push(s, t, 0)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3) }), { name: 'smoke', frame: 'building', finish: 'vapour', spare: 'detail' })
}
