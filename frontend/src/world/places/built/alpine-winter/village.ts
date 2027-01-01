import { PlaneGeometry } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { fromGeometry, type Shape, shapeOf, values } from '../../kit/shape'
import { rect } from '../curves'
import type { Work } from '../kind'
import { fire, shapesOf, SNOW } from './build'
import { glows } from './castle'
import type { Top } from './grounds'
import { CHALETS, LAMPS, LANES, offLane } from './lanes'
import { normalsOf } from './massif'
import { CHURCH, sunk, way } from './measures'
import { smooth } from '../../kit/noise'
import { noise } from './noise'
import { BANKS, courseOf, WATER } from './river'

// The village in the valley below. Its houses are those of the map, and ours along the lanes; what is ours besides is the church, the river,
// gardens and lamps.

/** How thickly it is built up at a spot, by what the brief tells and how low the land lies there. */
export const density = (at: Work['at']) => (u: number, v: number) => {
  const near = Math.exp(-(((v - CHURCH[1]) / 560) ** 2) - (((u - CHURCH[0]) / 250) ** 2))
  return near < 0.05 ? 0 : near * (1 - smooth(-95, -45, at(u, v) + sunk(u, v)))
}

/** The widest of ours, by size. */
const SIZES = [[9.4, 11.4], [11, 12.6], [12.6, 14.4]] as const
/** Those that stand nearest to where one looks at the village from, built with everything that they have. */
const CLOSE = way(68, 165, CHURCH)
const clearing = CHALETS.map(({ at }) => at)
/** What of the map makes room: houses where ours stand, and those in the middle of a lane. */
export const cleared: readonly { at: Spot; within: number }[] = [...clearing.map((at) => ({ at, within: 9.5 })), ...LANES.flatMap((line) => line.map((at) => ({ at, within: 4.5 }))), { at: CHURCH, within: 26 }, { at: [CHURCH[0], CHURCH[1] - 18], within: 10 }]

/** Snow that the plough and the roofs have piled up against the foot of a house. */
function banks(k: Kit, w: number, d: number, high = 0.9) {
  const [inner, outer] = [rect(-w, -d, w, d), rect(-w - 1.9, -d - 1.9, w + 1.9, d + 1.9)]
  inner.forEach((a, i) => {
    const j = (i + 1) % 4
    k.quad('snow', [outer[j][0], -1.2, outer[j][1]], [outer[i][0], -1.2, outer[i][1]], [a[0], high - i % 2 * 0.3, a[1]], [inner[j][0], high - i % 2 * 0.3, inner[j][1]], SNOW)
  })
}

/** The same house for those further off: two colours of wall, windows, a balcony and deep snow on its roof, in few faces. */
const lodge = (wide: number, deep: number, floors: number, fine: boolean, wood: string) => shapesOf((k) => {
  const random = chance(wide * 31 + floors)
  const [w, d] = [wide / 2, deep / 2]
  const [low, storey] = [2.9, 2.75]
  const eaves = low + floors * storey - 0.4
  const ridge = eaves + w * 0.52
  rect(-w, -d, w, d).forEach((a, n, all) => {
    const W = wall(a, all[(n + 1) % 4])
    const end = n % 2 === 0
    k.face('painted', W, 0, W.length, -3, low, 0, '#cfc6b6')
    k.face('painted', W, 0, W.length, low, eaves, 0.03, wood)
    if (end) k.tri('painted', W.at(W.length, eaves, 0.03), W.at(0, eaves, 0.03), W.at(w, ridge, 0.03), wood)
    const bays = fine ? 3 : 2
    for (let f = 0; f <= floors; f++) for (let i = 0; i < bays; i++) {
      if (random() < 0.22) continue
      const [s, y] = [(i + 0.5) * W.length / bays, f ? low + (f - 1) * storey + 0.85 : 0.95]
      k.quad('leaded', W.at(s + 0.62, y, 0.08), W.at(s - 0.62, y, 0.08), W.at(s - 0.62, y + 1.25, 0.08), W.at(s + 0.62, y + 1.25, 0.08), random() < 0.66 ? fire(random, 0.55) : '#0c0800', Array.from({ length: 4 }, (): Spot => [0.15, 0]))
    }
    if (end && fine) for (let f = 1; f <= floors; f++) {
      const y = low + (f - 1) * storey
      k.face('painted', W, 0.3, W.length - 0.3, y - 0.05, y + 0.9, 1.15, '#4a3324')
      k.quad('snow', W.at(W.length - 0.3, y + 0.9, 1.2), W.at(0.3, y + 0.9, 1.2), W.at(0.3, y + 1.02, 0), W.at(W.length - 0.3, y + 1.02, 0), SNOW)
      k.quad('painted', W.at(0.3, y - 0.05, 1.15), W.at(W.length - 0.3, y - 0.05, 1.15), W.at(W.length - 0.3, y - 0.05, 0), W.at(0.3, y - 0.05, 0), '#2c1f16')
    }
  })
  const [e, o, thick] = [1.3, 1.6, 0.62]
  const y = ridge - (w + e) * 0.52
  for (const side of [-1, 1]) {
    const four = (finish: string, a: Point, b: Point, c: Point, f: Point, colour: string) => (side > 0 ? k.quad(finish, a, b, c, f, colour) : k.quad(finish, b, a, f, c, colour))
    const [x, near, far] = [side * (w + e), d + o, -d - o]
    four('snow', [x * 0.98, y + thick, near - 0.1], [x * 0.98, y + thick, far + 0.1], [0, ridge + thick + 0.1, far + 0.1], [0, ridge + thick + 0.1, near - 0.1], SNOW)
    four('snow', [x, y, near], [x, y, far], [x * 0.98, y + thick, far + 0.1], [x * 0.98, y + thick, near - 0.1], SNOW)
    four('snow', [0, ridge, near], [x, y, near], [x * 0.98, y + thick, near - 0.1], [0, ridge + thick + 0.1, near - 0.1], SNOW)
    four('snow', [x, y, far], [0, ridge, far], [0, ridge + thick + 0.1, far + 0.1], [x * 0.98, y + thick, far + 0.1], SNOW)
    four('painted', [0, ridge - 0.04, near], [0, ridge - 0.04, far], [x, y - 0.04, far], [x, y - 0.04, near], '#2e2119')
  }
  k.box('painted', [w * 0.3, ridge - 1.4, -0.9], [w * 0.3 + 0.95, ridge + 1.5, 0], '#8d8376', 'bt')
  k.cap('snow', rect(w * 0.3 - 0.06, -0.96, w * 0.3 + 1, 0.06), ridge + 1.7, SNOW)
  if (fine) banks(k, w, d)
})

/** A house as they build there: a white floor of stone, brown wood over it with a balcony at each storey, and a broad low roof deep in snow. */
const chalet = (wide: number, deep: number, floors: number, fine: boolean) => shapesOf((k) => {
  const random = chance(wide * 10 + floors)
  const [w, d] = [wide / 2, deep / 2]
  const [low, storey] = [3.1, 2.75]
  const eaves = low + floors * storey - 0.4
  const ridge = eaves + w * 0.52
  const walls = rect(-w, -d, w, d).map((a, i, all) => wall(a, all[(i + 1) % 4]))
  walls.forEach((W, n) => {
    const end = n % 2 === 0
    k.face('stucco', W, 0, W.length, -4, low, 0, '#d9d2c6')
    k.face('boards', W, 0, W.length, low, eaves, 0.06, '#5a4130')
    if (end) k.tri('boards', W.at(W.length, eaves, 0.06), W.at(0, eaves, 0.06), W.at(w, ridge - 0.1, 0.06), '#553c2c')
    const bays = Math.floor(W.length / 2.6)
    for (let f = 0; f <= floors; f++) for (let i = 0; i < bays; i++) {
      const s = (i + 0.5) * W.length / bays
      const y = f ? low + (f - 1) * storey + 0.85 : 0.9
      const on = random() < 0.72
      const out = f ? 0.08 : 0.02
      if (fine) k.block('painted', W, s - 0.62, s + 0.62, y - 0.1, y + 1.4, 0, out + 0.02, f ? '#8a6a4c' : '#b9ad98', 'b')
      k.quad('leaded', W.at(s + 0.5, y, out + 0.03), W.at(s - 0.5, y, out + 0.03), W.at(s - 0.5, y + 1.25, out + 0.03), W.at(s + 0.5, y + 1.25, out + 0.03), on ? fire(random, 0.6) : '#0c0800', [[0, 0], [0.9, 0], [0.9, 1.1], [0, 1.1]])
    }
    if (end) for (let f = 1; f <= floors; f++) { // balconies along the ends, with snow on their rails
      const y = low + (f - 1) * storey
      k.block('boards', W, 0.3, W.length - 0.3, y - 0.1, y + 0.06, 0, 1.25, '#3b291d')
      k.block('boards', W, 0.3, W.length - 0.3, y + 0.06, y + 0.95, 1.13, 1.22, '#6b4a33', 'b')
      k.block('snow', W, 0.3, W.length - 0.3, y + 0.95, y + 1.08, 1.08, 1.27, SNOW, 'b')
    }
  })
  const [e, o] = [1.3, 1.75]
  const line = (x: number) => ridge - Math.abs(x) * 0.52
  for (const side of [-1, 1]) { // the roof, and half a metre of snow on it
    const [x, y] = [side * (w + e), line(w + e)]
    const quad = (finish: string, a: Point, b: Point, c: Point, f: Point, colour: string) => (side > 0 ? k.quad(finish, a, b, c, f, colour) : k.quad(finish, b, a, f, c, colour))
    const [near, far] = [d + o, -d - o]
    quad('boards', [0, ridge, near], [0, ridge, far], [x, y, far], [x, y, near], '#3b291d')
    for (const [up, inset, finish, colour] of [[0.16, 0, 'boards', '#4a3526'], [0.68, 0.16, 'snow', SNOW]] as const) {
      quad(finish, [x - side * inset, y + up, near - inset], [x - side * inset, y + up, far + inset], [0, ridge + up + 0.1, far + inset], [0, ridge + up + 0.1, near - inset], colour)
      const under = up === 0.16 ? 0 : 0.16
      quad(finish, [x, y + under, near], [x, y + under, far], [x - side * inset, y + up, far + inset], [x - side * inset, y + up, near - inset], colour)
      quad(finish, [0, ridge + under, near], [x, y + under, near], [x - side * inset, y + up, near - inset], [0, ridge + up + 0.1, near - inset], colour)
      quad(finish, [x, y + under, far], [0, ridge + under, far], [0, ridge + up + 0.1, far + inset], [x - side * inset, y + up, far + inset], colour)
    }
  }
  banks(k, w, d, 1)
  k.box('rubble', [w * 0.3, ridge - 1.4, -0.9], [w * 0.3 + 0.9, ridge + 1.3, 0], '#9a9084')
  k.box('snow', [w * 0.3 - 0.08, ridge + 1.3, -0.98], [w * 0.3 + 0.98, ridge + 1.6, 0.08], SNOW, '')
})

/** A black old barn that stands on discs of stone, to keep the mice out. */
const barn = () => shapesOf((k) => {
  for (const u of [-2, 2]) for (const v of [-2.4, 2.4]) {
    k.lathe('painted', u, v, [[0.16, -1], [0.14, 1.1]], '#3a2c22', 6)
    k.lathe('rubble', u, v, [[0.55, 1.1], [0.55, 1.24], [0, 1.24]], '#8f867a', 9)
  }
  rect(-2.4, -2.8, 2.4, 2.8).forEach((a, i, all) => {
    const W = wall(a, all[(i + 1) % 4])
    k.face('logs', W, 0, W.length, 1.25, 4.6, 0, '#3d2c21')
    if (i % 2 === 0) k.tri('logs', W.at(W.length, 4.6), W.at(0, 4.6), W.at(2.4, 5.9), '#3d2c21')
  })
  for (const side of [-1, 1]) {
    const a: Point[] = [[side * 3.2, 4.2, 3.5], [side * 3.2, 4.2, -3.5], [0, 5.95, -3.5], [0, 5.95, 3.5]]
    const up = (p: Point, by: number): Point => [p[0], p[1] + by, p[2]]
    const four = (finish: string, p: Point, q: Point, r: Point, s: Point, colour: string) => (side > 0 ? k.quad(finish, p, q, r, s, colour) : k.quad(finish, q, p, s, r, colour))
    four('boards', a[3], a[2], a[1], a[0], '#2e2119')
    four('snow', up(a[0], 0.6), up(a[1], 0.6), up(a[2], 0.6), up(a[3], 0.6), SNOW)
    four('snow', a[0], a[1], up(a[1], 0.6), up(a[0], 0.6), SNOW)
    four('snow', a[3], a[0], up(a[0], 0.6), up(a[3], 0.6), SNOW)
    four('snow', a[1], a[2], up(a[2], 0.6), up(a[1], 0.6), SNOW)
  }
})

/** The parish church: a long white nave, and a square tower whose slim spire of green copper comes to a point forty metres up. */
function church({ k }: Work, top: Top) {
  k.group = 'village church'
  const [u, v] = CHURCH
  const y = top(u, v)
  const [n, e] = [5.6, 15]
  rect(u - n, v - e, u + n, v + e).forEach((a, i, all) => {
    const W = wall(a, all[(i + 1) % 4])
    k.face('stucco', W, 0, W.length, y - 5, y + 10, 0, '#ddd6c9')
    if (i % 2 === 0) k.tri('stucco', W.at(W.length, y + 10), W.at(0, y + 10), W.at(n, y + 17), '#ddd6c9')
    else for (let s = 3; s < W.length; s += 4.8) k.quad('leaded', W.at(s + 0.8, y + 3, 0.05), W.at(s - 0.8, y + 3, 0.05), W.at(s - 0.8, y + 7.6, 0.05), W.at(s + 0.8, y + 7.6, 0.05), '#e08000', [[0, 0], [1.6, 0], [1.6, 4.6], [0, 4.6]])
  })
  for (const side of [-1, 1]) {
    const c: Point[] = [[u + side * (n + 0.7), y + 9.5, v + e + 0.6], [u + side * (n + 0.7), y + 9.5, v - e - 0.6], [u, y + 17.7, v - e - 0.6], [u, y + 17.7, v + e + 0.6]]
    const four = (a: Point, b: Point, d: Point, f: Point) => (side > 0 ? k.quad('snow', a, b, d, f, SNOW) : k.quad('snow', b, a, f, d, SNOW))
    const up = c.map(([a, b, d], i): Point => [a - side * (i < 2 ? 0.12 : 0), b + 0.7, d])
    four(up[0], up[1], up[2], up[3])
    four(c[0], c[1], up[1], up[0])
    four(c[3], c[0], up[0], up[3])
    four(c[1], c[2], up[2], up[1])
    if (side > 0) k.quad('boards', c[3], c[2], c[1], c[0], '#3a2a20')
    else k.quad('boards', c[2], c[3], c[0], c[1], '#3a2a20')
  }
  const [tu, tv, h] = [u, v - e - 2.9, 3.1]
  rect(tu - h, tv - h, tu + h, tv + h).forEach((a, i, all) => {
    const W = wall(a, all[(i + 1) % 4])
    k.face('stucco', W, 0, W.length, y - 5, y + 22, 0, '#d8d0c2')
    for (const s of [2.2, 4]) k.quad('leaded', W.at(s + 0.5, y + 17.4, 0.05), W.at(s - 0.5, y + 17.4, 0.05), W.at(s - 0.5, y + 20, 0.05), W.at(s + 0.5, y + 20, 0.05), '#906000', [[0, 0], [1, 0], [1, 2.6], [0, 2.6]])
    k.tri('stucco', W.at(W.length, y + 22), W.at(0, y + 22), W.at(h, y + 26.5), '#d8d0c2') // four small gables
    k.quad('gilt', W.at(h + 0.9, y + 21.6, 0.06), W.at(h - 0.9, y + 21.6, 0.06), W.at(h - 0.9, y + 23.4, 0.06), W.at(h + 0.9, y + 23.4, 0.06), '#c9ae6a')
  })
  k.lathe('seamed', tu, tv, [[h * 1.32, y + 21.8], [h * 0.84, y + 26], [h * 0.4, y + 33], [0, y + 40]], '#5f8f80', 8)
  k.lathe('gilt', tu, tv, [[0.06, y + 39.6], [0.05, y + 42], [0, y + 42.1]], '#b8934a', 5)
}

/** A band that follows a line: its cross-section as metres aside and up, set on a height of its own at each step. */
function band(line: readonly (readonly [u: number, v: number, ...rest: number[]])[], section: readonly (readonly [aside: number, up: (u: number, v: number, i: number) => number, across: number])[]) {
  const [position, across, index]: number[][] = [[], [], []]
  const n = section.length
  let run = 0
  line.forEach(([u, v], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [p, q] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    if (i) run += Math.hypot(u - line[i - 1][0], v - line[i - 1][1])
    section.forEach(([aside, up, own], j) => {
      const [x, z] = [u - q * aside, v + p * aside]
      position.push(x, up(x, z, i), z)
      across.push(own, run, Math.min(i, line.length - 1 - i))
      if (i && j) index.push((i - 1) * n + j - 1, (i - 1) * n + j, i * n + j - 1, (i - 1) * n + j, i * n + j, i * n + j - 1)
    })
  })
  const normal: number[] = []
  normalsOf(position, index, normal)
  if (normal[1] < 0) { // face up, whichever way it runs
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
    normalsOf(position, index, normal)
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), across: values(across, 3), lie: values(position.map(() => 0), 3) }, index)
}

/** The river between its banks of snow, from the ravine down the valley, and the mist on it. */
function river({ to, at, detail }: Work, top: Top) {
  const { spots } = courseOf(at)
  const line = curved(spots, detail.mouldings ? 3 : 1)
  const level = (i: number) => line[i][2]
  const bank = (up: number) => (u: number, v: number, i: number) => level(i) + up * (0.75 + 0.5 * noise(u / 13, v / 13))
  const shore = (u: number, v: number, i: number) => Math.max(top(u, v) + 0.25, level(i) + 0.6)
  to.add(joined([-1, 1].map((side) => band(line, [[side * BANKS, shore, 0], [side * 15, bank(2.9), 0], [side * 9.5, bank(2.3), 0], [side * 7.6, bank(0.9), 0], [side * 6.4, (_u, _v, i) => level(i) - 0.5, 0]]))), { name: 'river banks', frame: 'building', finish: 'winter' })
  to.add(band(line, [[-WATER, (_u, _v, i) => level(i), -1], [0, (_u, _v, i) => level(i), 0], [WATER, (_u, _v, i) => level(i), 1]]), { name: 'river', frame: 'building', finish: 'stream' })
  if (!detail.mouldings) return
  const [mist, across]: number[][] = [[], []]
  for (let i = 4; i + 3 < line.length; i += 3) for (const [n, t] of [[i, 0], [i + 3, 0], [i + 3, 1], [i, 0], [i + 3, 1], [i, 1]] as const) {
    mist.push(line[n][0], level(n) + 1 + t * 26, line[n][1])
    across.push(1 - Math.min(1, (n - 4) / 9, (line.length - 1 - n) / 9), t, 1) // thin at both ends
  }
  to.add(shapeOf({ position: values(mist, 3), across: values(across, 3) }), { name: 'river mist', frame: 'building', finish: 'vapour', spare: 'detail' })
}
/** A soft line through spots, each way between two in so many steps. */
function curved(spots: readonly (readonly [number, number, number])[], steps: number): [number, number, number][] {
  return spots.flatMap((q, i) => {
    const r = spots[i + 1]
    if (!r) return [[...q] as [number, number, number]]
    const [p, s] = [spots[Math.max(0, i - 1)], spots[Math.min(spots.length - 1, i + 2)]]
    return Array.from({ length: steps }, (_, n) => {
      const f = n / steps
      return [0, 1, 2].map((a) => q[a] + 0.5 * f * (r[a] - p[a] + f * (2 * p[a] - 5 * q[a] + 4 * r[a] - s[a] + f * (3 * (q[a] - r[a]) + s[a] - p[a])))) as [number, number, number]
    })
  })
}

/** The lanes: trodden and driven, with two tracks worn into them and the snow ploughed up on both sides. Over the river they run on bridges. */
function lanes(work: Work, top: Top, doors: readonly (readonly [u: number, v: number, half: number])[]) {
  const { to, at, k, detail } = work
  const { near } = courseOf(at)
  const over = (u: number, v: number) => {
    const [far, level] = near(u, v)
    return far < BANKS ? Math.max(top(u, v), level + 3.1) : top(u, v)
  }
  k.group = 'village bridges'
  const bands: Shape[] = []
  for (const line of LANES) {
    const some = detail.shadows ? line : line.filter((_, i) => i % 2 === 0 || i === line.length - 1)
    bands.push(band(some, [[-4.3, (u, v) => top(u, v) - 0.1, -1.3], [-3, (u, v) => over(u, v) + 0.75, -1], [-2.1, (u, v) => over(u, v) + 0.3, -0.7], [2.1, (u, v) => over(u, v) + 0.3, 0.7], [3, (u, v) => over(u, v) + 0.75, 1], [4.3, (u, v) => top(u, v) - 0.1, 1.3]]))
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      if (near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)[0] > 11) continue
      const [W, y] = [wall(a, b), near(...a)[1] + 3.1]
      for (const side of [-3.1, 3.1]) {
        k.block('boards', W, 0, W.length, y - 0.5, y + 0.85, side - 0.16, side + 0.16, '#5b4636')
        k.block('snow', W, 0, W.length, y + 0.85, y + 1.15, side - 0.28, side + 0.28, SNOW, 'b')
      }
    }
  }
  if (detail.mouldings) bands.push(...doors.flatMap(([u, v, half]) => footpath(u, v, half, top) ?? []))
  to.add(joined(bands), { name: 'village lanes', frame: 'building', finish: 'lane' })
}

/** Shapes of one finish as one. */
function joined(shapes: readonly Shape[]): Shape {
  let before = 0
  const index = shapes.flatMap(({ attributes: { position }, index: own }) => {
    const mine = Array.from(own!, (n) => n + before)
    before += position.array.length / 3
    return mine
  })
  const all = Object.entries(shapes[0].attributes).map(([name, { size }]) => [name, values(shapes.flatMap(({ attributes }) => Array.from(attributes[name].array)), size)] as const)
  return shapeOf(Object.fromEntries(all), index)
}

/** From each door of ours the way that its people have trodden to the lane. */
function footpath(u: number, v: number, half: number, top: Top): Shape | null {
  let [best, to]: [number, Spot] = [Infinity, [u, v]]
  for (const line of LANES) for (const spot of line) {
    const far = Math.hypot(spot[0] - u, spot[1] - v)
    if (far < best) [best, to] = [far, spot]
  }
  if (best > 30 || best < half + 4) return null
  const from = (t: number): Spot => [u + (to[0] - u) * t, v + (to[1] - v) * t]
  const [t0, t1] = [(half + 0.4) / best, 1 - 2.6 / best]
  const line = [0, 0.33, 0.67, 1].map((t): Spot => {
    const [a, b] = from(t0 + (t1 - t0) * t)
    const bend = Math.sin(t * Math.PI) * (noise(u, v) - 0.5) * 2.4
    return [a - (to[1] - v) / best * bend, b + (to[0] - u) / best * bend]
  })
  return band(line, [[-1.15, (a, b) => top(a, b) + 0.06, 0.85], [0, (a, b) => top(a, b) + 0.3, 0.35], [1.15, (a, b) => top(a, b) + 0.06, 0.85]])
}

/** A fence of split wood along a garden, half sunk in the snow. */
const fence = () => shapesOf((k) => {
  for (const x of [-3, -1, 1, 3]) k.box('painted', [x - 0.07, -0.6, -0.07], [x + 0.07, 1, 0.07], '#4b382a')
  for (const y of [0.35, 0.72]) k.box('painted', [-3.4, y, -0.05], [3.4, y + 0.12, 0.05], '#5b4534', '')
  k.box('snow', [-3.4, 0.84, -0.09], [3.4, 0.95, 0.09], SNOW)
})
/** A lamp on its post, as they stand along the lanes. */
const lantern = () => shapesOf((k) => {
  k.lathe('iron', 0, 0, [[0.08, -0.5], [0.05, 3.5]], '#26231f', 5)
  k.lathe('ember', 0, 0, [[0.12, 3.5], [0.2, 3.9], [0, 3.95]], '#ffb060', 5)
  k.lathe('snow', 0, 0, [[0.3, 3.95], [0.16, 4.15], [0, 4.2]], SNOW, 5)
})

/** Everything of ours in the valley. */
export function village(work: Work, top: Top) {
  const { to, at, detail } = work
  const random = chance(1865)
  church(work, top)
  river(work, top)
  const kinds = new Map<string, { make: () => ReturnType<typeof chalet>; stands: Stand[] }>()
  const put = (key: string, make: () => ReturnType<typeof chalet>, stand: Stand) => {
    const kind = kinds.get(key) ?? { make, stands: [] }
    kind.stands.push(stand)
    kinds.set(key, kind)
  }
  const { near } = courseOf(at)
  const garden: Stand[] = []
  const doors: [number, number, number][] = []
  const warm: [number, number, number][] = []
  CHALETS.forEach(({ at: [u, v], turn, size, floors }, i) => {
    if (near(u, v)[0] < BANKS + 3 || (!detail.shadows && i % 3 === 2)) return
    const [wide, deep] = SIZES[size]
    const stand = { at: [u, top(u, v), v] as const, turn }
    const wood = ['#553c2c', '#463125', '#6a4c37'][(size + floors) % 3]
    if (detail.mouldings && Math.hypot(u - CLOSE[0], v - CLOSE[1]) < 165) put(`chalet ${size} ${floors}`, () => chalet(wide, deep, floors, true), stand)
    else put(`lodge ${size} ${floors}`, () => lodge(wide, deep, floors, detail.mouldings, wood), stand)
    doors.push([u, v, deep / 2])
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const spot = (x: number, z: number): Spot => [u + x * c + z * s, v - x * s + z * c]
    if (random() < 0.42) warm.push([...spot(wide * 0.15 + 0.5, -0.45), top(u, v) + 2.9 + floors * 2.75 - 0.4 + wide * 0.26 + 1.5])
    if (detail.mouldings && random() < 0.6) {
      const [x, z] = spot(0, (random() < 0.5 ? -1 : 1) * (deep / 2 + 4.6))
      if (offLane(x, z) > 4.6 && near(x, z)[0] > BANKS) garden.push({ at: [x, top(x, z), z], turn: turn + (random() - 0.5) * 0.1 })
    }
  })
  for (const [bearing, far, turn] of [[258, 286, 0.4], [261, 278, 1.1], [286, 300, 0.7], [290, 306, 2], [244, 300, 0.2]] as const) {
    const [u, v] = way(bearing, far)
    put('barn', barn, { at: [u, top(u, v), v], turn })
  }
  lanes(work, top, doors)
  const posts = LAMPS.filter(([u, v]) => near(u, v)[0] > BANKS - 8)
  for (const [u, v] of posts) {
    glows.push([u, top(u, v) + 3.9, v, 4.2])
    if (detail.mouldings) put('lantern', lantern, { at: [u, top(u, v), v] })
  }
  garden.forEach((stand) => put('fence', fence, stand))
  for (const [key, { make, stands }] of kinds) for (const { finish, shape } of make()) to.crowd(to.shape(`${key} ${finish}`, () => shape), stands, { name: `village ${key.split(' ')[0]}s ${finish}`, frame: 'building', finish })
  // a light beside a door here and there, where the map has houses
  const thick = density(at)
  for (let tries = 0, set = 0; tries < 4000 && set < (detail.mouldings ? 230 : 130); tries++) {
    const [u, v] = [CHURCH[0] + (random() - 0.5) * 1100, CHURCH[1] + (random() - 0.5) * 1700]
    if (random() > thick(u, v) * 1.4 || offLane(u, v) < 24) continue
    glows.push([u, top(u, v) + 2.6 + random() * 3, v, 1.1 + random()])
    set++
  }
  if (detail.mouldings) chimneys(work, warm)
}

/** Smoke that stands over the village in the still air, and leans all one way higher up. */
function chimneys({ to }: Work, warm: readonly (readonly [u: number, v: number, y: number])[]) {
  const [position, across]: number[][] = [[], []]
  warm.forEach(([u, v, y], n) => {
    const high = 16 + n * 7 % 13
    for (const turn of [0.5, 2]) for (let i = 0; i < 4; i++) for (const [a, s] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
      const t = (i + a) / 4
      const wide = 0.45 + t * 2.6
      position.push(u + Math.cos(turn + n) * s * wide + t * t * 9, y + t * high, v + Math.sin(turn + n) * s * wide + t * t * 3)
      across.push(s, t, 0)
    }
  })
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3) }), { name: 'village smoke', frame: 'building', finish: 'vapour', spare: 'detail' })
}

/** Every glow there is, in one crowd. */
export function light({ to }: Work) {
  to.crowd(to.shape('spark', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), glows.map(([u, y, v, size]): Stand => ({ at: [u, y, v], size })), { name: 'glows', frame: 'building', finish: 'sparks' })
  glows.length = 0
}
