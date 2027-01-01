import { chance } from '../../kit/random'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { shapeOf, values } from '../../kit/shape'
import { Color } from 'three'
import type { Work } from '../kind'
import { apart, facing, limb, tube, turned } from './draw'
import { BEAM, CLOTHS, HALF, IRON, lie, LONG, RIDGE } from './measures'
import { gull } from './people'

// What the town has put out for its new mayor: the table with the chain, the bunting, and the bench that was promised.

const [DARK, PLUM, ROBE, FUR, GOLD] = ['#4a3323', '#5c2744', '#8a2f3e', '#e4ded0', '#d9a93f']

/** The table on its carpet of boards. */
function table(k: Kit, [u, v]: Spot) {
  const [w, d] = [1.55, 1.5]
  const y = lie(u, v - d) + 0.05
  k.box('plain', [u - w + 0.06, lie(u, v + d) - 0.2, v - d], [u + w - 0.06, y - 0.02, v + d - 0.06], '#3a2f27')
  for (let i = 0; i < 10; i++) k.box('plain', [u - w, y - 0.045, v - d + i * 0.3 + 0.008], [u + w, y + 0.02, v - d + i * 0.3 + 0.292], ['#7f6d58', '#73604b', '#85745e', '#796651'][i * 7 % 4], '')
  for (let i = 0; i < 11; i++) { // short upright boards close its front and its sides
    const x = u - w + 0.02 + i * (2 * w - 0.04) / 11
    k.box('plain', [x, lie(x, v + d) - 0.1, v + d - 0.07], [x + 0.27, y - 0.045, v + d - 0.03], ['#4f4235', '#584939', '#483c30'][i * 5 % 3])
  }
  for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
    const z = v - d + i * 0.3
    k.box('plain', [u + side * (w - 0.05) - 0.02, lie(u, z + 0.3) - 0.1, z + 0.01], [u + side * (w - 0.05) + 0.02, y - 0.045, z + 0.28], ['#4f4235', '#584939', '#483c30'][i * 5 % 3])
  }
  const foot = y + 0.02
  const top = foot + 0.8
  // plum velvet to the ground, in folds
  const [a, b] = [0.92, 0.42]
  const edge: Spot[] = []
  const round = (from: Spot, to: Spot, n: number) => { for (let i = 0; i < n; i++) edge.push([from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n]) }
  const [long, short] = k.fine ? [18, 8] : [6, 3]
  round([u + a, v - b], [u + a, v + b], short)
  round([u + a, v + b], [u - a, v + b], long)
  round([u - a, v + b], [u - a, v - b], short)
  round([u - a, v - b], [u + a, v - b], long)
  edge.forEach(([p, q], i) => {
    const [r, s] = edge[(i + 1) % edge.length]
    const out = (x: number, z: number, n: number): Spot => [x + Math.sign(x - u) * (Math.abs(x - u) > a - 0.01 ? 1 : 0) * (n % 2 ? 0.075 : 0.02), z + Math.sign(z - v) * (Math.abs(z - v) > b - 0.01 ? 1 : 0) * (n % 2 ? 0.075 : 0.02)]
    const [[p1, q1], [r1, s1]] = [out(p, q, i), out(r, s, i + 1)]
    k.quad('plain', [r1, foot, s1], [p1, foot, q1], [p, top, q], [r, top, s], i % 2 ? '#532340' : PLUM)
  })
  facing(k, 'plain', [[u - a, top, v - b], [u + a, top, v - b], [u + a, top, v + b], [u - a, top, v + b]], '#67304d', [0, 1, 0])
  k.box('plain', [u - a - 0.005, top - 0.05, v + b - 0.01], [u + a + 0.005, top - 0.02, v + b + 0.012], GOLD)

  // the cushion leans on a stand, and on it lies a chain of gold links with its badge
  const LEAN = 0.72
  const on = (x: number, along: number, up: number): Point => [u - 0.22 + x, top + 0.05 + along * Math.sin(LEAN) + up * Math.cos(LEAN), v + 0.34 - along * Math.cos(LEAN) + up * Math.sin(LEAN)]
  const pillow = (r: number, up: number): { at: Point; r: Spot } => ({ at: on(0, 0.24, up), r: [0.3 * r, 0.24 * r] })
  tube(k, 'plain', [pillow(0.7, -0.03), pillow(0.96, -0.01), pillow(1, 0.02), pillow(0.92, 0.045), pillow(0.5, 0.062), pillow(0.1, 0.064)], '#7d3a5c', k.fine ? 16 : 8)
  for (const x of [-0.28, 0.28]) for (const along of [0.03, 0.45]) tube(k, 'gilt', [0, 0.05, 0.1].map((h, n) => ({ at: on(x, along - (along > 0.3 ? -h : h) * 0.6, 0.01), r: n === 1 ? [0.022, 0.022] : [0.008, 0.008] })), GOLD, 5, [0.3, 1, 0.3])
  const links = k.fine ? 28 : 14
  for (let i = 0; i < links; i++) {
    const t = i / (links - 1) * 2 - 1
    const [x, along] = [Math.sin(t * 2.15) * 0.17, 0.12 + Math.abs(t) ** 1.7 * 0.3]
    const over = 0.066 - 0.028 * Math.hypot(x / 0.3, (along - 0.24) / 0.24) ** 2
    tube(k, 'gilt', [{ at: on(x, along, over - 0.006), r: [0.021, 0.027] }, { at: on(x, along, over + 0.014), r: [0.013, 0.018] }], GOLD, 7)
  }
  tube(k, 'gilt', [{ at: on(0, 0.06, 0.045), r: [0.068, 0.078] }, { at: on(0, 0.06, 0.07), r: [0.058, 0.068] }], GOLD, 12)
  tube(k, 'plain', [{ at: on(0, 0.06, 0.07), r: [0.036, 0.044] }, { at: on(0, 0.06, 0.078), r: [0.03, 0.036] }], '#2c5a86', 10)
  // the ballot box, a paper half in
  k.box('boards', [u + 0.4, top, v - 0.18], [u + 0.74, top + 0.3, v + 0.14], DARK)
  k.box('boards', [u + 0.38, top + 0.3, v - 0.2], [u + 0.76, top + 0.34, v + 0.16], '#5d4230', '')
  facing(k, 'plain', [[u + 0.48, top + 0.33, v - 0.02], [u + 0.66, top + 0.33, v - 0.02], [u + 0.67, top + 0.48, v - 0.04], [u + 0.49, top + 0.48, v - 0.04]], '#e6e2d6', [0, 0, 1])
  k.box('gilt', [u + 0.54, top + 0.13, v + 0.14], [u + 0.6, top + 0.2, v + 0.152], GOLD)

  // the carved chair behind it, with the robe over its back
  const c = v - 0.92
  for (const x of [-0.3, 0.3]) for (const z of [-0.26, 0.26]) turned(k, 'plain', u + x, c + z, [[0.035, foot], [0.045, foot + 0.12], [0.03, foot + 0.2], [0.042, foot + 0.36], [0.035, z < 0 ? foot + 1.42 : foot + 0.72], [0.05, z < 0 ? foot + 1.47 : foot + 0.74], [0, z < 0 ? foot + 1.56 : foot + 0.77]], DARK, k.fine ? 8 : 5)
  k.box('plain', [u - 0.34, foot + 0.4, c - 0.3], [u + 0.34, foot + 0.48, c + 0.3], PLUM, '')
  k.box('boards', [u - 0.3, foot + 0.52, c - 0.285], [u + 0.3, foot + 1.36, c - 0.235], '#553a28', '')
  tube(k, 'plain', [{ at: [u - 0.3, foot + 1.4, c - 0.26], r: [0.05, 0.03] }, { at: [u, foot + 1.56, c - 0.26], r: [0.07, 0.03] }, { at: [u + 0.3, foot + 1.4, c - 0.26], r: [0.05, 0.03] }], DARK, 6, [0, 1, 0])
  for (const x of [-0.3, 0.3]) k.box('plain', [u + x - 0.04, foot + 0.7, c - 0.26], [u + x + 0.04, foot + 0.75, c + 0.3], DARK, '')
  const folds = k.fine ? 9 : 4
  for (let i = 0; i < folds; i++) {
    const [x0, x1] = [-0.27 + i * 0.5 / folds, -0.27 + (i + 1) * 0.5 / folds]
    const bulge = (n: number) => (n % 2 ? 0.05 : 0)
    const line = (x: number, n: number): Point[] => [[u + x * 1.1, foot + 0.56, c - 0.14 + bulge(n)], [u + x, foot + 1.3, c - 0.2 + bulge(n) * 0.6], [u + x, foot + 1.4, c - 0.26], [u + x, foot + 1.3, c - 0.33 - bulge(n) * 0.6], [u + x * 1.1, foot + 0.3, c - 0.4 - bulge(n)]]
    const [left, right] = [line(x0, i), line(x1, i + 1)]
    for (let n = 0; n < 4; n++) facing(k, 'cloths', [left[n], right[n], right[n + 1], left[n + 1]], i % 2 ? ROBE : '#7a2836', n < 2 ? [0, 0.2, 1] : [0, 0.2, -1])
  }
  tube(k, 'plain', [-0.28, -0.1, 0.08, 0.25].map((x) => ({ at: [u + x, foot + 1.41, c - 0.26] as const, r: [0.05, 0.075] as const })), FUR, 8, [0, 1, 0])
  for (const x of [-0.285, 0.245]) tube(k, 'plain', [0.58, 0.9, 1.2, 1.38].map((h) => ({ at: [u + x, foot + h, c - 0.16 - Math.max(0, h - 1.2) * 0.3] as const, r: [0.042, 0.03] as const })), FUR, 6)
}

/** The new bench under the windows of the low row, a ribbon still round it. */
function bench(k: Kit, [u, v]: Spot) {
  const y = lie(u, v - 0.9)
  const wood = ['#b98a55', '#ad7f4c', '#c2955f']
  for (let i = 0; i < 4; i++) k.box('plain', [u - 0.2 + i * 0.125, y + 0.43, v - 0.9], [u - 0.2 + i * 0.125 + 0.11, y + 0.47, v + 0.9], wood[i % 3], '')
  for (let i = 0; i < 3; i++) k.box('plain', [u - 0.27 - i * 0.02, y + 0.56 + i * 0.13, v - 0.9], [u - 0.23 - i * 0.02, y + 0.66 + i * 0.13, v + 0.9], wood[(i + 1) % 3], '')
  for (const end of [-0.82, 0.82]) {
    const low = lie(u, v + end)
    k.box('plain', [u - 0.27, low - 0.05, v + end - 0.04], [u - 0.2, y + 0.94, v + end + 0.04], wood[1])
    k.box('plain', [u + 0.22, low - 0.05, v + end - 0.04], [u + 0.29, y + 0.66, v + end + 0.04], wood[1])
    k.box('plain', [u - 0.27, y + 0.62, v + end - 0.045], [u + 0.31, y + 0.67, v + end + 0.045], wood[0], '')
  }
  // the ribbon, and a bow with two tails
  const red = '#a3293a'
  k.box('plain', [u - 0.34, y + 0.405, v - 0.06], [u + 0.315, y + 0.485, v + 0.06], red, '')
  k.box('plain', [u - 0.345, y + 0.42, v - 0.06], [u - 0.2, y + 0.99, v + 0.06], red, '')
  for (const side of [-1, 1]) {
    tube(k, 'plain', [[0, 0.02], [0.08, 0.07], [0.19, 0.085], [0.24, 0.02]].map(([a, r]) => ({ at: [u + 0.33, y + 0.5 + a * 0.35, v + side * a] as const, r: [r, 0.035] as const })), red, 7, [0, 1, 0])
    k.quad('cloths', [u + 0.33, y + 0.49, v + side * 0.02 - 0.03], [u + 0.33, y + 0.49, v + side * 0.02 + 0.03], [u + 0.36, y + 0.18, v + side * 0.12 + 0.05], [u + 0.36, y + 0.18, v + side * 0.12 - 0.05], red)
  }
}

/** Where the two lamp posts stand that the bunting is tied to. */
const POSTS: readonly Spot[] = [[-4.75, 20.2], [4.35, 20.9]]
const POST = 4.1

/** A lantern of iron and glass: its glass, its cap and its foot. */
function lantern(k: Kit, u: number, y: number, v: number) {
  k.lathe('lampGlass', u, v, [[0.1, y], [0.165, y + 0.36]], '#efe9da', 4)
  k.lathe('iron', u, v, [[0.02, y - 0.12], [0.06, y - 0.06], [0.115, y - 0.02], [0.115, y + 0.02]], IRON, 4)
  k.lathe('iron', u, v, [[0.185, y + 0.34], [0.2, y + 0.38], [0.09, y + 0.5], [0.08, y + 0.56], [0.035, y + 0.6], [0, y + 0.68]], IRON, 4)
  for (let i = 0; i < 4; i++) {
    const t = i * Math.PI / 2
    limb(k, 'iron', [u + Math.sin(t) * 0.103, y, v + Math.cos(t) * 0.103], [u + Math.sin(t) * 0.168, y + 0.36, v + Math.cos(t) * 0.168], 0.009, 0.009, IRON, 4)
  }
}

function lamps(k: Kit, sides: number) {
  for (const [u, v] of POSTS) {
    const y = lie(u, v)
    turned(k, 'iron', u, v, [[0.17, y - 0.1], [0.17, y + 0.12], [0.13, y + 0.16], [0.12, y + 0.7], [0.14, y + 0.74], [0.07, y + 0.82], [0.055, y + 2.6], [0.075, y + 2.63], [0.075, y + 2.68], [0.05, y + 2.72], [0.04, y + POST - 0.62], [0.06, y + POST - 0.58], [0.03, y + POST - 0.5]], IRON, sides)
    limb(k, 'iron', [u - 0.34, y + POST - 0.95, v], [u + 0.34, y + POST - 0.95, v], 0.018, 0.018, IRON, 5)
    lantern(k, u, y + POST - 0.42, v)
  }
  // on iron arms from the walls
  for (const [u, v, y, du, dv] of [[-HALF, LONG - 0.65, 3.9, -1, 0], [HALF, LONG - 0.65, 3.9, 1, 0], [-8.35, 0.95, 3.5, 1, 0], [-9.05, 7, 3.1, 1, 0], [8.75, 5, 3.3, -1, 0], [8.5, 14.9, 2.3, -1, 0], [-6, -10.3, 3.9, 0, 1], [6.4, -10.3, 3.9, 0, 1]] as const) {
    const [e, f] = [u + du * 0.62, v + dv * 0.62]
    limb(k, 'iron', [u - du * 0.1, y + 0.72, v - dv * 0.1], [e, y + 0.78, f], 0.02, 0.016, IRON, 5)
    limb(k, 'iron', [u - du * 0.1, y + 0.2, v - dv * 0.1], [u + du * 0.45, y + 0.74, v + dv * 0.45], 0.013, 0.013, IRON, 5)
    lantern(k, e, y + 0.08, f)
  }
}

/** Small cloths on ropes, from the corners of the hall to the lamp posts and to the houses on either side. */
function bunting(work: Work) {
  const { to, whole, detail } = work
  const high = BEAM + 0.25
  const tops = POSTS.map(([u, v]): Point => [u, lie(u, v) + POST - 0.95, v])
  const ropes: [Point, Point, number][] = [
    [[-HALF - 0.05, high, LONG + 0.1], tops[0], 0.9], [[HALF + 0.05, high, LONG + 0.1], tops[1], 0.9],
    [tops[0], [-10.05, 3.4, 15.2], 0.45], [tops[1], [8.3, 2.9, 15.1], 0.45], [[-HALF - 0.05, high, LONG + 0.05], [-9.1, 4.7, 9.5], 0.5], [[HALF + 0.05, high, LONG + 0.05], [8.6, 3.9, 9.9], 0.5],
  ]
  const [position, normal, color, hang]: number[][] = [[], [], [], []]
  const step = whole ? 0.36 : detail.shadows ? 0.5 : 0.62
  const colours = CLOTHS.map((each) => new Color(each).toArray())
  ropes.forEach(([a, b, sag], r) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const flat = Math.hypot(b[0] - a[0], b[2] - a[2])
    const [p, q] = [(b[0] - a[0]) / flat, (b[2] - a[2]) / flat]
    const at = (t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
    const n = Math.round(long / step)
    for (let i = 0; i < n; i++) {
      const [m, tone] = [at((i + 0.5) / n), colours[(i + r) % 4]]
      const [w, h] = [step * 0.41, step * 0.92]
      const [left, right] = [at((i + 0.5) / n - w / long), at((i + 0.5) / n + w / long)]
      // two pieces to each, so that it can bend
      const mid = (side: Point): Point => [(side[0] + m[0]) / 2, (side[1] + m[1]) / 2 - h * 0.5, (side[2] + m[2]) / 2]
      const tip: Point = [m[0], m[1] - h, m[2]]
      const [lm, rm] = [mid(left), mid(right)]
      for (const [x, d] of [[left, 0], [lm, 0.3], [right, 0], [right, 0], [lm, 0.3], [rm, 0.3], [lm, 0.3], [tip, 1], [rm, 0.3]] as const) {
        position.push(...x)
        normal.push(-q, 0.2, p)
        color.push(...tone)
        hang.push(d * h)
      }
    }
    if (whole) apart(work, 'ropes', (k) => { for (let i = 0; i < 10; i++) limb(k, 'plain', at(i / 10), at((i + 1) / 10), 0.009, 0.009, '#cfc7b4', 3) })
  })
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), hang: values(hang, 1) }), { name: 'bunting', frame: 'building', finish: 'flags', casts: true, receives: true })
}

/** Gulls: on the ridges, on the turret, by the fish, and a few in the air. */
function gulls(k: Kit, sides: number, all: boolean) {
  const random = chance(61)
  const sat: Point[] = [[0, RIDGE + 0.1, -1.2], [0, RIDGE + 0.1, -3.6], [-12.1, 11.2, 6.4], [12.2, 10.6, 0.4], [12.3, 10.5, 2.2], [-4.75, lie(-4.75, 20.2) + POST + 0.24, 20.2]]
  for (const at of all ? sat : sat.slice(0, 3)) gull(k, at, random() * 6.3, null, sides)
  for (const [u, y, v, lift] of [[-8.5, 15.5, 2, 0.9], [-5.2, 18.2, -6, 0.5], [7.5, 16.4, 4, 1], [11, 19, -12, 0.2], [-14, 20, -20, 0.8], [16, 22, -18, 0.7]].slice(0, all ? 6 : 4) as [number, number, number, number][]) gull(k, [u, y, v], random() * 6.3, lift, sides)
  gull(k, [5, lie(5, 17.6), 17.6], 0.7, null, sides)
  gull(k, [-3.8, lie(-3.8, 19.4), 19.4], 2.2, null, sides)
}

export function ceremony(work: Work) {
  const { whole, detail } = work
  apart(work, 'own table', (k) => {
    table(k, [2.35, 15.1])
    bench(k, [-7.75, 7.6])
  })
  apart(work, 'own lanterns', (k) => lamps(k, whole ? 12 : 7))
  apart(work, 'gulls', (k) => gulls(k, detail.shadows ? 7 : 5, detail.shadows !== false))
  bunting(work)
}
