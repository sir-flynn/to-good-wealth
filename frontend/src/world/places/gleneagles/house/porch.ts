import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, wall } from '../../kit/building/Walls'
import { BAY, BUFF, FOOT, GREEN, REVEAL } from './measures'

const STEP = '#8b857b'
const GLASS = '#9db8b4'
/** The porch: its outer face, its two sides, and the top of its walls. */
const FRONT = 2.9
const NEAR = 63.6
const FAR = 72.4
const TOP = 5.05

export function porch(k: Kit) {
  k.group = 'stone'
  const W = wall([FRONT, FAR], [FRONT, NEAR])
  for (const Q of [wall([9.2, FAR], [FRONT, FAR]), wall([FRONT, NEAR], [9.2, NEAR])]) {
    k.front('stone', Q, FOOT, TOP, [{ s: Q.length / 2, w: 1.35, y0: 1.35, y1: 4.25, floor: 0, reveal: REVEAL }], BAY)
    for (const s of [0.35, Q.length - 0.35]) k.block('stone', Q, s - 0.36, s + 0.36, 0, TOP - 0.4, 0, 0.12, BAY)
  }
  for (const s of [0.65, W.length - 0.65]) k.block('stone', W, s - 0.65, s + 0.65, FOOT, 4.2, -0.9, 0.02, BAY)
  for (const s of [2.4, W.length - 2.4]) k.block('stone', W, s - 0.35, s + 0.35, FOOT, 4.2, -0.7, 0, BAY)
  k.block('stone', W, 0, W.length, 4.2, TOP, -0.9, 0.02, BAY)
  const doors = wall([6.6, FAR], [6.6, NEAR])
  k.face('stone', doors, 0, doors.length, 0, 4.4, 0, '#8f7c5d')
  k.box('stone', [FRONT, FOOT, NEAR + 0.1], [6.7, 0.42, FAR - 0.1], STEP)
  for (const g of [-1.7, 0, 1.7]) {
    const s = doors.length / 2 + g
    k.block('white', doors, s - 0.82, s + 0.82, 0.42, 3.85, 0, 0.05, '#6b3f1f')
    k.pane(doors, s - 0.68, s + 0.68, 0.9, 3.7, 0.07, { nx: 2, ny: 5, type: GLAZING.modern })
  }
  const outline: Spot[] = [[9.2, FAR], [FRONT, FAR], [FRONT, NEAR], [9.2, NEAR]]
  k.sweep('stone', outline, [[0, TOP - 0.42], [0.12, TOP - 0.38], [0.12, TOP - 0.2], [0.42, TOP], [0.46, TOP + 0.2], [0, TOP + 0.28]], BUFF, false)
  k.cap('lead', outline, TOP + 0.26, '#7d7f80')
  k.parapet(outline, TOP + 0.28, { h: 0.92, inward: 0.1 })
  for (let i = 0; i < 4; i++) k.box('stone', [FRONT - 1.9 + i * 0.42, FOOT, 65.2], [FRONT + 0.6, 0.02 + i * 0.12, 70.8], STEP)
  for (const v of [64.4, 71.6]) k.box('stone', [FRONT - 2.0, FOOT, v - 0.7], [FRONT, 0.95, v + 0.7], BAY)
  canopy(k)
}

/** Two posts on stone blocks, a gabled glass roof, and a lacework of iron. */
function canopy(k: Kit) {
  const u = -3.7
  const [a, b] = [64.1, 71.9]
  const m = (a + b) / 2
  const [eave, ridge] = [5.0, 6.35]
  const low = eave - 0.95
  for (const v of [a, b]) {
    k.group = 'stone'
    k.box('stone', [u - 0.75, FOOT, v - 0.75], [u + 0.75, 0.85, v + 0.75], BAY)
    k.group = 'canopy'
    k.lathe('iron', u, v, [
      [0.32, 0.85], [0.32, 1.1], [0.2, 1.2], [0.2, 3.6], [0.27, 3.65], [0.27, 3.85], [0.21, 3.95], [0.21, 5.6], [0.3, 5.7], [0.3, 5.9], [0.1, 6.0], [0.24, 6.3], [0.12, 6.5], [0.3, 6.95], [0, 6.8],
    ], GREEN, 8)
  }
  const sheet = (long: number, h: number): Spot[] => [[0, 0], [long, 0], [long, h], [0, h]]
  k.quad('glassroof', [u, eave, b], [FRONT, eave, b], [FRONT, ridge, m], [u, ridge, m], GLASS, sheet(6.6, 4))
  k.quad('glassroof', [FRONT, eave, a], [u, eave, a], [u, ridge, m], [FRONT, ridge, m], GLASS, sheet(6.6, 4))
  for (const v of [a, b]) {
    bar(k, [u, eave, v], [FRONT, eave, v])
    bar(k, [u, low, v], [FRONT, low, v])
    k.quad('lace', [u, low, v], [FRONT, low, v], [FRONT, eave, v], [u, eave, v], GREEN, sheet(6.6, 0.95))
  }
  bar(k, [u, low, a], [u, low, b])
  bar(k, [u, eave, a], [u, ridge, m])
  bar(k, [u, ridge, m], [u, eave, b])
  bar(k, [u, ridge, m], [FRONT, ridge, m])
  k.quad('lace', [u, low, a], [u, low, b], [u, eave, b], [u, eave, a], GREEN, sheet(7.8, 0.95))
  k.tri('lace', [u, eave, a], [u, eave, b], [u, ridge, m], GREEN)
  for (const [v, g] of [[a, 1], [b, -1]]) k.tri('lace', [u, low, v], [u, low, v + g * 1.5], [u, low - 1.45, v], GREEN)
}

/** A square bar between two points. */
function bar(k: Kit, p: Point, q: Point, half = 0.09) {
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
  const long = Math.hypot(...d)
  const beside = cross(d, [0, 1, 0])
  const S = beside.map((value) => value / (Math.hypot(...beside) || 1) * half)
  const T = cross(d, S).map((value) => value / long)
  const corner = (end: Point, [i, j]: readonly number[]): Point => [0, 1, 2].map((w) => end[w] + S[w] * i + T[w] * j) as unknown as Point
  const round = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  round.forEach((here, i) => {
    const next = round[(i + 1) % 4]
    k.quad('iron', corner(p, here), corner(p, next), corner(q, next), corner(q, here), GREEN)
  })
}
