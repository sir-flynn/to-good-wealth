import { Color } from 'three'
import { Faces, type Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { figure } from '../../kit/people/figure'
import type { Work } from '../kind'
import { FOURTH, MAIN, THIRD, TOP, UPPER } from './lines'
import { COLOURS as C, MIDSHIPS, rich } from './measures'
import { clockwise, shell } from './skin'

// What makes a deck one to live on: loungers, sofas, a table laid for twelve, somebody at breakfast, and her tender.

/** A box with round corners, in axes turned by `turn` about its middle. */
function round([u, v]: Spot, long: number, deep: number, turn = 0, r = 0.12): Spot[] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const own = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], i) => [0, 1, 2].map((n): Spot => {
    const t = (i + n / 2) * Math.PI / 2
    return [a * (long / 2 - r) + Math.cos(t) * r, b * (deep / 2 - r) + Math.sin(t) * r]
  }))
  return clockwise(own.map(([a, b]): Spot => [u + a * c - b * s, v + a * s + b * c]))
}
/** A cushion or a slab of wood with soft edges. */
function pad(k: Faces, ring: readonly Spot[], y0: number, y1: number, colour: string, finish = 'linen') {
  const soft = Math.min(0.06, (y1 - y0) * 0.4)
  shell(k, finish, ring, [[0, y0], [0, y1 - soft], [-soft, y1]], colour, { soft: true })
  k.cap(finish, ring.map(([u, v], i): Spot => {
    const [p, q] = [ring[(i + ring.length / 2) % ring.length][0], ring[(i + ring.length / 2) % ring.length][1]]
    const long = Math.hypot(p - u, q - v)
    return [u + (p - u) / long * soft, v + (q - v) / long * soft]
  }), y1, colour)
}

function lounger(k: Faces, u: number, v: number, y: number) {
  pad(k, round([u, v], 2.1, 0.78), y + 0.2, y + 0.3, C.teak, 'teak')
  for (const a of [-0.85, 0.85]) k.box('teak', [u + a - 0.05, y, v - 0.34], [u + a + 0.05, y + 0.21, v + 0.34], C.teak)
  pad(k, round([u - 0.3, v], 1.45, 0.72), y + 0.3, y + 0.44, C.linen)
  // its back, raised towards the bow
  const [a, b, h] = [u + 0.42, u + 1.02, 0.42]
  const at = (x: number, lift: number, side: number) => [x, y + 0.36 + (x - a) / (b - a) * h + lift, v + side * 0.36] as const
  k.quad('linen', at(a, 0.1, 1), at(b, 0.1, 1), at(b, 0.1, -1), at(a, 0.1, -1), C.linen)
  for (const side of [-1, 1]) {
    const four = [at(a, -0.05, side), at(b, -0.05, side), at(b, 0.1, side), at(a, 0.1, side)] as const
    if (side > 0) k.quad('linen', four[0], four[1], four[2], four[3], C.linen)
    else k.quad('linen', four[1], four[0], four[3], four[2], C.linen)
  }
  k.quad('linen', at(b, -0.05, 1), at(b, -0.05, -1), at(b, 0.1, -1), at(b, 0.1, 1), C.linen)
  pad(k, round([u + 0.86, v], 0.28, 0.5, 0, 0.1), y + 0.72, y + 0.88, '#efe9dc')
}

/** A sofa with a back along its far side: `turn` says which way it looks, 0 towards the bow. */
function sofa(k: Faces, [u, v]: Spot, wide: number, y: number, turn: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (a: number, b: number): Spot => [u + a * c - b * s, v + a * s + b * c]
  pad(k, round(at(0, 0), 0.95, wide, turn), y + 0.1, y + 0.42, C.linen)
  pad(k, round(at(-0.4, 0), 0.25, wide, turn, 0.1), y + 0.42, y + 0.82, C.linen)
  const n = Math.max(2, Math.round(wide / 0.9))
  for (let i = 0; i < n; i++) pad(k, round(at(-0.16, (i + 0.5) / n * wide - wide / 2), 0.2, 0.52, turn, 0.08), y + 0.44, y + 0.8, i % 3 ? '#e9e2d3' : '#4f7f8c')
}

function table(k: Faces, [u, v]: Spot, long: number, deep: number, y: number, tall = 0.74) {
  pad(k, round([u, v], long, deep, 0, 0.2), y + tall - 0.07, y + tall, '#d9d2c4', 'house')
  k.lathe('house', u, v, [[0.34, y], [0.1, y + 0.1], [0.1, y + tall - 0.07]], C.steel, 10)
}
function chair(k: Faces, u: number, v: number, y: number, turn: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  pad(k, round([u, v], 0.5, 0.5, turn, 0.08), y + 0.36, y + 0.46, C.linen)
  pad(k, round([u - c * 0.24, v - s * 0.24], 0.08, 0.5, turn, 0.035), y + 0.46, y + 0.86, C.linen)
  for (const [a, b] of [[-0.2, -0.2], [-0.2, 0.2], [0.2, -0.2], [0.2, 0.2]]) k.lathe('house', u + a * c - b * s, v + a * s + b * c, [[0.02, y], [0.02, y + 0.37]], C.teak, 4)
}

function furniture({ k }: Work) {
  k.group = 'garden things aboard'
  for (const x of [22, 25.4, 28.8]) for (const side of [-1, 1]) {
    lounger(k, x + 1.1 - MIDSHIPS, side * 4.3, MAIN)
    k.lathe('house', x + 1.9 - MIDSHIPS, side * 3.55, [[0.16, MAIN], [0.05, MAIN + 0.05], [0.05, MAIN + 0.4], [0.26, MAIN + 0.42], [0.26, MAIN + 0.46], [0, MAIN + 0.46]], C.teak, 10)
  }
  // breakfast, out of the sun under the brow
  const [bu, bv] = [37 - MIDSHIPS, 3.6]
  table(k, [bu, bv], 1.5, 1.5, MAIN)
  chair(k, bu - 1.15, bv, MAIN, 0)
  chair(k, bu + 1.15, bv, MAIN, Math.PI)
  for (const [a, b] of [[-0.45, 0], [0.45, 0], [0, 0.3]]) k.lathe('house', bu + a, bv + b, [[0.15, MAIN + 0.74], [0.17, MAIN + 0.765], [0, MAIN + 0.765]], '#efece4', 10)
  sofa(k, [37 - MIDSHIPS, -3.6], 3, MAIN, 0)
  // the upper deck: two sofas that look astern over the pool
  for (const side of [-1, 1]) sofa(k, [41.4 - MIDSHIPS, side * 2.5], 3.4, UPPER, Math.PI)
  table(k, [39.4 - MIDSHIPS, 0], 1.6, 1, UPPER, 0.4)
  // the third: a table for twelve under its roof
  const [tu, tv] = [44.4 - MIDSHIPS, 0]
  table(k, [tu, tv], 1.3, 6.2, THIRD)
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) chair(k, tu + side * 1.05, -2.5 + i, THIRD, side > 0 ? Math.PI : 0)
  // the fourth: somewhere to lie and look at the mountains
  for (const side of [-1, 1]) sofa(k, [47 - MIDSHIPS, side * 2.3], 2.8, FOURTH, 0)
  table(k, [49 - MIDSHIPS, 0], 1, 1, FOURTH, 0.38)
  // broad cushions on the sun deck, where nobody from the quay can look
  for (const v of [-1.4, 1.4]) pad(k, round([-5.2, v * 1.1], 3, 2.2, 0, 0.3), TOP - 0.02, TOP + 0.43, C.linen)
}

/** Her tender, 14 metres by 4, as the board has her: white, a dark house, teak, and a bow that leans back. She lies at the platform with her stern to it. */
function tender(work: Work) {
  const { to } = work
  const whole = rich(work)
  const k = new Faces(() => 0.5)
  const LONG = 14
  const side = (t: number, h: number) => 2 * (0.88 + 0.12 * smooth(0, 0.3, t)) * Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55) ** 2.4) * (0.84 + 0.16 * Math.max(0, h))
  const top = (t: number) => 1.15 + 0.5 * smooth(0.25, 1, t)
  const at = (t: number, y: number, way: number) => [LONG * t - 1.2 * Math.max(0, y / top(t)) * smooth(0.65, 1, t), y, way * side(t, y / top(t))] as const
  const n = whole ? 26 : 12
  for (const way of [-1, 1]) for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n]
    const strip = (y0: (t: number) => number, y1: (t: number) => number, finish: string, colour: string) => {
      const four = [at(a, y0(a), way), at(b, y0(b), way), at(b, y1(b), way), at(a, y1(a), way)] as const
      const faces = [a, b, b, a].map((t) => { const [p, q] = [at(Math.max(0, t - 0.02), 0.8, way), at(Math.min(1, t + 0.02), 0.8, way)]; const long = Math.hypot(q[0] - p[0], q[2] - p[2]); return [-(q[2] - p[2]) / long * way, 0.12, (q[0] - p[0]) / long * way] as const })
      if (way > 0) k.quad(finish, four[0], four[1], four[2], four[3], colour, undefined, faces)
      else k.quad(finish, four[1], four[0], four[3], four[2], colour, undefined, [faces[1], faces[0], faces[3], faces[2]])
    }
    strip(() => -0.4, () => 0.16, 'hull', C.boot)
    strip(() => 0.16, top, 'hull', C.hull)
    strip((t) => top(t) - 0.24, (t) => top(t) - 0.2, 'hull', C.teak)
  }
  const edge = Array.from({ length: n + 1 }, (_, i) => at(i / n, top(i / n) - 0.12, 1)).map(([x, , z]): Spot => [x, z - 0.03])
  for (let i = 0; i < n; i++) k.quad('teak', [edge[i][0], top(i / n) - 0.12, edge[i][1]], [edge[i + 1][0], top((i + 1) / n) - 0.12, edge[i + 1][1]], [edge[i + 1][0], top((i + 1) / n) - 0.12, -edge[i + 1][1]], [edge[i][0], top(i / n) - 0.12, -edge[i][1]], C.teak)
  k.quad('hull', [0, -0.4, -1.5], [0, -0.4, 1.5], [0, 1.15, 1.76], [0, 1.15, -1.76], C.hull)
  const cabin = (aft: number, fore: number, half: number): Spot[] => [...Array.from({ length: 7 }, (_, i): Spot => { const a = (i / 6 - 0.5) * Math.PI; return [fore - 1.8 + Math.cos(a) * 1.8, Math.sin(a) * half] }), [aft, half], [aft, -half]]
  shell(k, 'house', cabin(4.6, 10.6, 1.5), [[0, 1], [-0.05, 1.5]], C.house)
  shell(k, 'rooms', cabin(4.7, 10.4, 1.42), [[0, 1.5], [-0.22, 2.42]], '#ff6000', { floor: 1.2 })
  shell(k, 'house', cabin(3.5, 10.2, 1.5), [[-0.3, 2.42], [0, 2.5], [-0.02, 2.58], [-0.3, 2.66]], C.house, { soft: true })
  k.cap('house', clockwise(cabin(3.8, 9.9, 1.2)), 2.66, C.house)
  for (const way of [-1, 1]) k.box('house', [3.7, 1, way * 1.3 - 0.05], [3.85, 2.45, way * 1.3 + 0.05], C.house)
  pad(k, round([1.05, 0], 0.8, 2.6), 1.03, 1.5, C.linen)
  for (const way of [-1, 1]) pad(k, round([2.2, way * 1.05], 1.5, 0.6), 1.03, 1.42, C.linen)
  k.box('teak', [-0.9, 0.3, -1.5], [0.2, 0.42, 1.5], C.teak, '')
  for (const { finish, shape } of k.raise()) to.crowd(to.shape(`tender ${finish}`, () => shape), [{ at: [-52.4, 0, 8.3], turn: -Math.PI / 2 }], { name: `own tender ${finish}`, frame: 'building', finish, casts: finish !== 'rooms', receives: true })
}

/** Somebody at the bow rail, by the pool and on the upper deck, and one of her crew at the steps in white and navy. */
function company({ to, people, whole }: Work) {
  if (!whole) return
  const floors: readonly (readonly [u: number, y: number])[] = [[-40, 1.45], [-21, MAIN], [-13.4, UPPER], [-8, THIRD], [20, FOURTH]]
  const floor = (u: number) => floors.find(([to_]) => u < to_)?.[1] ?? 13.42
  people([{ u: -23.4, v: -4.9, n: 2, pose: 'glass' }, { u: -17.9, v: 0.6, n: 2, pose: 'glass' }, { u: 47.6, v: 1.5, n: 1, turn: 0.5 }, { u: 48.4, v: 0.9, n: 1, turn: 0.9 }, { u: -14.6, v: 4.2, n: 2, pose: 'glass' }], floor)
  const crew = figure('stand')
  for (const [part, finish, colour] of [['coats', 'cloth', '#e6e3da'], ['legs', 'cloth', '#1d2740'], ['heads', 'skin', '#b98563']] as const) {
    to.crowd(to.shape(`stand ${part}`, () => crew[part]), [{ at: [-51.6, 1.45, 4.6], turn: 0.5, colour: new Color(colour) }], { name: part, frame: 'building', finish, casts: true, receives: true, spare: 'detail' })
  }
}

export function aboard(work: Work) {
  tender(work)
  if (!rich(work)) return
  furniture(work)
  company(work)
}
