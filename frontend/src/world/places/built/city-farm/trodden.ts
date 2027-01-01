import type { Spot } from '../../kit/building/Faces'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { BARN, BEDS, FRAME, HENS, laneAt, LOOSE, PADDOCK, POND } from './measures'
import { smooth } from '../../kit/noise'

// What feet, hooves and wheels have made of the ground, and where the grass was left alone. The paint of the plot has a dot every five
// centimetres, which is too coarse for a straw: so the yard has a skin of its own, which says at each point what lies there.

const hill = (u: number, v: number, [a, b]: Spot, r: number) => Math.exp(-((u - a) ** 2 + (v - b) ** 2) / (r * r))
/** 1 within a box, and less and less over its edge. */
const boxed = (u: number, v: number, [u0, v0, u1, v1]: readonly [number, number, number, number], soft: number) => smooth(-soft, soft, Math.min(u - u0, u1 - u, v - v0, v1 - v))

/** A bend through its points, as a line of short pieces. */
const bend = (points: readonly Spot[]): Spot[] => points.slice(1, -2).flatMap((_, i) => Array.from({ length: 8 }, (__, n): Spot => {
  const t = n / 8
  const of = (k: 0 | 1) => {
    const [a, b, c, d] = [0, 1, 2, 3].map((j) => points[i + j][k])
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  }
  return [of(0), of(1)]
}))
/** How far a spot lies from a line, more than nothing on its left. */
function aside(line: readonly Spot[], u: number, v: number) {
  let least = 99
  for (let i = 0; i + 1 < line.length; i++) {
    const [[a, b], [c, d]] = [line[i], line[i + 1]]
    const [x, y] = [c - a, d - b]
    const t = Math.min(1, Math.max(0, ((u - a) * x + (v - b) * y) / (x * x + y * y)))
    const far = Math.hypot(u - a - t * x, v - b - t * y)
    if (far < Math.abs(least)) least = far * Math.sign((u - a) * y - (v - b) * x || 1)
  }
  return least
}
/** The cart's way from the gate to the barn, between the hen house and the paddock. */
const CART = bend([[-34, 13], [-28.5, 11.6], [-19, 9.6], [-12.6, 5], [-11.1, -4], [-7.5, -11], [-1, -13], [4, -13.2]])
/** And a path that somebody has mown through the meadow, to a bench by the pond. */
export const MOWN = bend([[-62, -14], [-52, -8.5], [-43, -6], [-35.5, -1.5], [-30.5, 5.5], [-27, 11], [-22, 14]])
export const mownAt = (u: number, v: number) => Math.abs(aside(MOWN, u, v))

/** What lies at a spot: how far it is bare, wet, strewn with straw, gravel, chips of wood, and how far it is from the middle of the cart's ruts and of the lane. */
export function trodden(u: number, v: number) {
  const { west, east, north, south } = PADDOCK
  const lane = laneAt(v)
  const track = aside(CART, u, v)
  const inYard = Math.min(boxed(u, v, [-40, -21.5, -1.4, 21.2], 1.3), smooth(lane + 2.9, lane + 4.4, u))
  const alley = boxed(u, v, [-3, -8, 15, -4], 1)
  const behind = boxed(u, v, [14, -10, 16.4, 20], 0.9) * 0.9
  const field = boxed(u, v, [west, north, east, south], 0.5) * (1 - 0.75 * hill(u, v, [10.8, 6.6], 2.6) - 0.5 * hill(u, v, [3, 11.5], 3))
  /** Nobody treads right under a fence. */
  const rail = Math.min(Math.abs(u - west) + (v < north || v > south ? 9 : 0), Math.abs(v - south) + (u < west || u > east ? 9 : 0), Math.abs(v - north) + (u < west || u > east ? 9 : 0))
  const chips = boxed(u, v, [BEDS.west - 1.3, BEDS.north - 1.3, BEDS.west + 2 * BEDS.wide + 3.4, BEDS.north + 3 * BEDS.long + 2 * BEDS.path + 1.3], 0.5)
  const laned = smooth(3.2, 2.3, Math.abs(u - lane))
  const gate = hill(u, v, [lane + 2.6, 11], 4)
  const corner = Math.max(hill(u, v, [-19, 18.5], 3), hill(u, v, [-5, 19], 2.6) * 0.8, hill(u, v, [-18, -18], 4) * 0.8)
  const bare = Math.max(inYard - 0.7 * corner, alley, behind, field, chips, laned * 0.96, gate) - 0.62 * Math.exp(-((rail / 0.32) ** 2)) * (1 - gate)
  return {
    bare: Math.max(0, bare),
    wet: Math.min(1, hill(u, v, [12.2, 9.5], 2.2) * 1.2 + field * 0.34 + 0.45 * hill(u, v, FRAME.at, 3.4) + 0.5 * hill(u, v, [west + 1, 1.5], 1.8) + 0.5 * hill(u, v, [lane + 5.6, 10.4], 1.6) + 0.5 * hill(u, v, [-2.2, -6.8], 1.3)),
    straw: Math.min(1, hill(u, v, [BARN.west - 1.4, BARN.middle], 3.6) * 1.1 + hill(u, v, [-6, -12], 4) * 0.5 + hill(u, v, [10.4, -2.4], 1.9) + hill(u, v, [HENS[0] - 0.8, HENS[1] + 1], 2.6) * 0.55 + field * 0.12 + inYard * 0.07 + hill(u, v, [-18.5, 14], 2) * 0.6),
    gravel: Math.min(1, Math.max(laned, gate * 1.1, inYard * 0.16)),
    chips: chips * (1 - field),
    track, lane: u - lane,
  }
}

/** The skin over the yard, the paddock, the lane and the paths between the beds. The lane goes on to either road in strips of its own. */
export function trod(work: Work) {
  const { whole } = work
  const every = whole ? 1 : 1.9
  const sheet = (n: number, m: number, spot: (x: number, y: number) => Spot) => skinOf(work, Math.round(n / every), Math.round(m / every), spot)
  sheet(61.5, 54, (x, y) => [-32.5 + 61.5 * x, -27 + 54 * y])
  for (const [v, long] of [[-62, 35], [27, 46]]) sheet(8, long / 2, (x, y) => [laneAt(v + long * y) - 4 + 8 * x, v + long * y])
}

function skinOf({ at, to }: Work, n: number, m: number, spot: (x: number, y: number) => Spot) {
  const [position, normal, metres, color, lanes, index]: number[][] = [[], [], [], [], [], []]
  const open: number[] = []
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const [u, v] = spot(i / n, j / m)
    const { bare, wet, straw, gravel, chips, track, lane } = trodden(u, v)
    open.push(u > BARN.west + 0.6 && u < BARN.east - 0.6 && v > BARN.north + 0.6 && v < BARN.south - 0.6 ? 0 : bare)
    position.push(u, at(u, v) + 0.012, v)
    normal.push(0, 1, 0)
    metres.push(Math.max(-3, Math.min(3, track)), chips)
    color.push(bare, wet, straw, gravel)
    lanes.push(Math.max(-3, Math.min(3, lane)))
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i
    if (Math.max(...[a, a + 1, a + n + 1, a + n + 2].map((c) => open[c])) > 0.05) index.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2)
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 4), lane: values(lanes, 1) }, index), { name: 'own trodden ground', frame: 'building', finish: 'trodden', receives: true })
}

/** Uncut grass on three crossed cards, each drawn blade by blade. `kind` says what flowers in it: nothing, buttercups, clover or daisies. */
export type Meadow = 'grass' | 'buttercups' | 'clover' | 'daisies'
export const MEADOWS: readonly Meadow[] = ['grass', 'buttercups', 'clover', 'daisies']
export function card(kind: Meadow) {
  const [wide, high] = [1.15, 0.66]
  const [position, normal, metres, color, index]: number[][] = [[], [], [], [], []]
  for (let c = 0; c < 3; c++) {
    const a = c * Math.PI / 3 + 0.3
    const from = MEADOWS.indexOf(kind) * 40 + c * 10
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const off = (c - 1) * 0.11
      position.push(Math.cos(a) * (x - 0.5) * wide - Math.sin(a) * off, y * high, Math.sin(a) * (x - 0.5) * wide + Math.cos(a) * off)
      normal.push(0, 1, 0)
      metres.push(from + 1 + x * wide, y * high)
      color.push(1, 1, 1)
    }
    index.push(c * 4, c * 4 + 1, c * 4 + 2, c * 4, c * 4 + 2, c * 4 + 3)
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3) }, index)
}
export const SWARD = LOOSE.sward

/** Whether a spot lies in the pond or on its bank. */
export const byPond = (u: number, v: number, more = 1.5) => ((u - POND.at[0]) / (POND.wide + more)) ** 2 + ((v - POND.at[1]) / (POND.deep + more)) ** 2 < 1
