import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING } from '../../kit/building/Walls'
import { FOOT, side } from './measures'

const PAINT = '#8c8473'
const GOLDEN = '#c79f58'
const GLASS = '#aab3b2'
const TOP = 5.45

/** The restaurant to the east: an orangery of painted timber on golden stone, with two glass roofs. */
export function orangery(k: Kit) {
  k.group = 'stone'
  const outline: Spot[] = [[77.6, 64], [89.2, 64], [89.2, 80.4], [84, 80.4], [84, 86], [77.6, 86]]
  for (let i = 0; i < outline.length - 1; i++) {
    const W = side(outline, i)
    const count = Math.max(1, Math.round(W.length / 1.28))
    k.face('stone', W, -0.1, W.length + 0.1, FOOT, 1.1, 0.1, GOLDEN)
    k.quad('stone', W.at(W.length, 1.1, 0.1), W.at(0, 1.1, 0.1), W.at(0, 1.1, -0.05), W.at(W.length, 1.1, -0.05), GOLDEN)
    const openings = Array.from({ length: count }, (_, q) => {
      const both = { floor: 0, sill: false, reveal: PAINT, s: (q + 0.5) * W.length / count, w: W.length / count - 0.24, nx: 3, type: GLAZING.timber }
      return [{ ...both, y0: 1.3, y1: 3.25, ny: 3, recess: 0.1 }, { ...both, y0: 3.45, y1: 4.55, ny: 2, recess: 0.08 }]
    }).flat()
    k.front('white', W, 1.1, TOP, openings, PAINT)
  }
  k.sweep('white', outline, [[0, 4.72], [0.1, 4.78], [0.1, 4.9], [0, 4.95], [0, TOP - 0.2], [0.18, TOP - 0.06], [0.22, TOP + 0.08], [-0.2, TOP + 0.14]], '#9a9282', false)
  k.group = 'roof'
  k.cap('white', outline, TOP - 0.05, '#8f8a80')
  for (const [u0, u1, v0, v1, h] of [[77.6, 83.7, 78, 85.7, 1.25], [77.8, 88.9, 64.3, 80.1, 1.5]]) {
    const q = (u1 - u0) / 2
    const [A, B]: Point[] = [[u0 + q, TOP + h, v1 - Math.min(q, 3)], [u0 + q, TOP + h, v0 + Math.min(q, 3)]]
    k.tri('glassroof', [u0, TOP, v1], [u1, TOP, v1], A, GLASS)
    k.tri('glassroof', [u1, TOP, v0], [u0, TOP, v0], B, GLASS)
    k.quad('glassroof', [u1, TOP, v1], [u1, TOP, v0], B, A, GLASS)
    k.quad('glassroof', [u0, TOP, v0], [u0, TOP, v1], A, B, GLASS)
  }
}
