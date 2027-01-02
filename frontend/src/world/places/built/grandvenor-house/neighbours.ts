import type { Point, Spot } from '../../kit/building/Faces'
import { oval } from '../curves'
import type { Work } from '../kind'
import { facing } from './draw'
import type { Light } from './lamps'
import { IRON, LANE } from './measures'

// What lies beyond the wood, invented like all the rest: a few roofs among the trees with their lamps lit, and the lane that goes round to them.

const TRACK = '#8d7b60'
/** A straight piece of the lane, in steps of some seven metres. */
const straight = ([a, b]: Spot, [u, v]: Spot): Spot[] => {
  const n = Math.ceil(Math.hypot(u - a, v - b) / 7)
  return Array.from({ length: n }, (_, i): Spot => [a + (u - a) * i / n, b + (v - b) * i / n])
}
/** The lane: past the gate, round the end of the wood in two bends, and away behind it. */
const line: readonly Spot[] = [...straight([210, LANE], [-88, LANE]), ...oval([-88, -24], 46, LANE + 24, 0, -90, 15), ...oval([-30, -24], 104, 88, -94, -180, 22), ...straight([-23, -112], [205, -102])]

/** The houses stand beside the lane: how far along it, as a share; how long, how deep, and how high their walls; and whether the gable is turned to it. */
const HOUSES = [
  { along: 0.12, long: 13, deep: 9, high: 5.8, turned: false }, { along: 0.51, long: 15, deep: 9, high: 5.8, turned: true }, { along: 0.6, long: 15, deep: 9, high: 5.8, turned: false },
  { along: 0.67, long: 17, deep: 9.5, high: 6, turned: false }, { along: 0.76, long: 14, deep: 9, high: 5.6, turned: true }, { along: 0.86, long: 18, deep: 9.5, high: 6, turned: false }, { along: 0.96, long: 15, deep: 10, high: 6.2, turned: true },
].map((house) => { // each on the far side of the lane from the wood, behind a garden
  const i = Math.floor(house.along * (line.length - 2))
  const [[a, b], [c, d]] = [line[i], line[i + 1]]
  const away = 24 / Math.hypot(c - a, d - b)
  return { ...house, u: a + (d - b) * away, v: b - (c - a) * away }
})

/** Whether the lane or a neighbour's house and garden are here, and no tree can be. */
export const inhabited = (u: number, v: number) => HOUSES.some(({ u: a, v: b, long }) => Math.hypot(a - u, b - v) < long * 0.5 + 6 || (Math.abs(a - u) < 11 && v > b && v < b + 30)) || line.some(([a, b]) => Math.hypot(a - u, b - v) < 5)

export function neighbours({ k, at }: Work): Light[] {
  const lights: Light[] = []
  // the lane beyond the painted ground
  line.slice(1).forEach((b, i) => {
    const a = line[i]
    if (Math.abs(a[0]) < 88 && Math.abs(b[0]) < 88 && a[1] > -80) return
    const [p, q] = [i ? line[i - 1] : a, line[i + 2] ?? b]
    const edge = ([u, v]: Spot, [u0, v0]: Spot, [u1, v1]: Spot, side: number): Point => {
      const long = Math.hypot(u1 - u0, v1 - v0)
      const [x, z] = [u + (v1 - v0) / long * side * 2.3, v - (u1 - u0) / long * side * 2.3]
      return [x, at(x, z) + 0.16, z]
    }
    facing(k, 'canvas', [edge(a, p, b, 1), edge(b, a, q, 1), edge(b, a, q, -1), edge(a, p, b, -1)], TRACK, [0, 1, 0])
  })
  // a lamp here and there along it
  for (let i = 9; i < line.length; i += 11) {
    const [u, v] = line[i]
    if (Math.abs(u) < 50 && v > 0) continue
    const y = at(u, v)
    k.lathe('iron', u, v + 3.4, [[0.07, y - 0.3], [0.05, y + 3.2]], IRON, 5)
    k.lathe('glow', u, v + 3.4, [[0.1, y + 3.2], [0.16, y + 3.55], [0, y + 3.7]], '#ffd79a', 6)
    lights.push({ at: [u, y + 3.4, v + 3.4], reach: 7 })
  }
  for (const { u, v, long, deep, high, turned } of HOUSES) {
    const y = at(u, v)
    /** From the house's own axes, where its ridge runs along x. */
    const P = (x: number, up: number, z: number): Point => (turned ? [u + z, y + up, v - x] : [u + x, y + up, v + z])
    const way = (x: number, up: number, z: number): Point => (turned ? [z, up, -x] : [x, up, z])
    const [BRICKS, TILES] = ['#735042', '#554540']
    /** A block under a gabled roof, its ridge along x or across it. */
    const block = (x0: number, x1: number, z0: number, z1: number, walls: number, cross: boolean) => {
      const Q = (s: number, up: number, t: number): Point => (cross ? P(x0 + (x1 - x0) * t, up, z0 + (z1 - z0) * s) : P(x0 + (x1 - x0) * s, up, z0 + (z1 - z0) * t))
      const W = (s: number, up: number, t: number): Point => (cross ? way(t, up, s) : way(s, up, t))
      const rise = (cross ? x1 - x0 : z1 - z0) * 0.5
      for (const t of [0, 1]) {
        facing(k, 'bricks', [Q(0, -3, t), Q(1, -3, t), Q(1, walls, t), Q(0, walls, t)], BRICKS, W(0, 0, t * 2 - 1))
        facing(k, 'canvas', [Q(-0.03, walls - 0.25, t * 1.08 - 0.04), Q(1.03, walls - 0.25, t * 1.08 - 0.04), Q(1.03, walls + rise, 0.5), Q(-0.03, walls + rise, 0.5)], TILES, W(0, 1, t * 2 - 1))
        facing(k, 'bricks', [Q(t, -3, 0), Q(t, -3, 1), Q(t, walls, 1), Q(t, walls, 0)], BRICKS, W(t * 2 - 1, 0, 0))
        facing(k, 'bricks', [Q(t, walls, 0), Q(t, walls, 1), Q(t, walls + rise - 0.1, 0.5), Q(t, walls + rise - 0.1, 0.5)], BRICKS, W(t * 2 - 1, 0, 0))
      }
    }
    const [l, d] = [long / 2, deep / 2]
    block(-l, l, -d, d, high, false)
    block(l * 0.28, l * 0.84, -d - 2.6, d + 2.6, high - 0.4, true)
    for (const x of [-l * 0.62, l * 0.1]) {
      const c = [P(x - 0.5, high + 1, -0.4), P(x + 0.5, high + d + 1.5, 0.4)]
      k.box('bricks', [Math.min(c[0][0], c[1][0]), c[0][1], Math.min(c[0][2], c[1][2])], [Math.max(c[0][0], c[1][0]), c[1][1], Math.max(c[0][2], c[1][2])], BRICKS)
    }
    // windows on both long sides, two in three of them lit
    for (const side of [-1, 1]) for (const [n, x] of [-0.78, -0.42, -0.06, 0.56].entries()) for (const floor of [0, 1]) {
      const z = side * (n === 3 ? d + 2.64 : d + 0.04)
      const lit = (n + floor + (side > 0 ? 0 : 1)) % 3 > 0
      const pane = [[-0.55, 0], [0.55, 0], [0.55, 1.35], [-0.55, 1.35]].map(([a, b]) => P(x * l + a, 0.95 + floor * 2.6 + b, z)) as [Point, Point, Point, Point]
      facing(k, 'glow', pane, lit ? '#f2b96a' : '#1c1f26', way(0, 0, side))
      if (lit && floor === 0 && n % 2 === 0) lights.push({ at: P(x * l, 1.7, z + side * 0.3) })
    }
    lights.push({ at: P(-l * 0.25, 2.3, d + 0.5), reach: 8 })
  }
  return lights
}
