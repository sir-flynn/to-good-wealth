import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { rect } from '../curves'
import type { Clear, Work } from '../kind'
import { apart, facing, limb, tube, turned } from './draw'
import { IRON, SEA } from './measures'

// The west quay, where somebody stands to see the whole old town over the water, and the boats that lie there.

/** The top of the quay, and where its edge runs. */
const [TOP, EDGE, FROM, TO] = [SEA + 3, 204, -30, 120]
export const QUAY = { u0: FROM, v0: EDGE, u1: TO, v1: 232 } as const
export const clears: readonly Clear[] = [{ ring: [FROM, EDGE - 6, TO, EDGE - 6, TO, 232, FROM, 232], of: ['houses', 'trees', 'streets'] }]

/** The ground lies under the quay as far as it reaches, and under the water before it. */
export function dredged(u: number, v: number, given: number) {
  const aside = Math.max(0, FROM + 6 - u, u - TO + 6) / 20
  if (aside >= 1 || v < EDGE - 30 || v > 262) return given
  const wanted = v < EDGE + 1 ? SEA - 2.5 : TOP - 0.35
  const blend = Math.max(aside, v < EDGE ? Math.max(0, EDGE - 10 - v) / 20 : Math.max(0, v - 234) / 28)
  return given + (wanted - given) * (1 - Math.min(1, blend))
}

const BOATS = ['#3a5f7c', '#cfccc0', '#7a322c', '#2c4358', '#46614d', '#262e38', '#b0924f']
/** A coble: the open fishing boat of this coast, high and sharp at the bow and flat at the stern. */
function coble(k: Kit, [u, v]: Spot, turn: number, size: number, colour: string, mast: boolean, cabin: boolean) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (x: number, y: number, z: number): Point => [u + (x * c + z * s) * size, SEA + y * size, v + (z * c - x * s) * size]
  const across = (x: number, z: number): Point => [x * c + z * s, 0, z * c - x * s]
  const ribs: [z: number, half: number, top: number][] = k.fine
    ? [[-3.1, 0.75, 0.78], [-2.3, 0.96, 0.74], [-1.4, 1.1, 0.74], [-0.3, 1.16, 0.77], [0.7, 1.11, 0.85], [1.5, 0.95, 0.96], [2.2, 0.72, 1.1], [2.8, 0.44, 1.26], [3.25, 0.19, 1.4], [3.5, 0.02, 1.5]]
    : [[-3.1, 0.75, 0.78], [-1.6, 1.08, 0.74], [0.2, 1.15, 0.8], [1.8, 0.86, 1.02], [2.8, 0.42, 1.28], [3.5, 0.02, 1.5]]
  ribs.slice(1).forEach(([z1, h1, t1], i) => {
    const [z0, h0, t0] = ribs[i]
    for (const side of [-1, 1]) {
      const out = across(side, 0)
      const wall = (y0: number, y1: number, a: number, b: number, tone: string) => facing(k, 'plain', [at(side * h0 * a, y0 * t0, z0), at(side * h1 * a, y0 * t1, z1), at(side * h1 * b, y1 * t1, z1), at(side * h0 * b, y1 * t0, z0)], tone, out)
      wall(-0.3, 0.16, 0.72, 0.84, '#4a2b27')
      wall(0.16, 0.72, 0.84, 0.98, colour)
      wall(0.72, 1, 0.98, 1.02, '#dedacd')
      facing(k, 'plain', [at(side * h0, t0 - 0.06, z0), at(side * h1, t1 - 0.06, z1), at(side * h1 * 0.8, t1 * 0.45, z1), at(side * h0 * 0.8, t0 * 0.45, z0)], '#a88a62', across(-side, 0))
    }
    facing(k, 'plain', [at(-h0 * 0.84, t0 * 0.45, z0), at(h0 * 0.84, t0 * 0.45, z0), at(h1 * 0.84, t1 * 0.45, z1), at(-h1 * 0.84, t1 * 0.45, z1)], '#8d7355', [0, 1, 0])
  })
  const [z, h, t] = ribs[0]
  facing(k, 'plain', [at(-h, -0.2, z), at(h, -0.2, z), at(h, t, z), at(-h, t, z)], colour, across(0, -1))
  for (const b of [-1.9, -0.5, 1]) facing(k, 'plain', [at(-0.95, 0.66, b), at(0.95, 0.66, b), at(0.95, 0.66, b + 0.3), at(-0.95, 0.66, b + 0.3)], '#b99b70', [0, 1, 0])
  if (cabin) {
    const [w, z0, z1, top] = [0.62, 0.5, 1.7, 1.95]
    for (const side of [-1, 1]) facing(k, 'plain', [at(side * w, 0.5, z0), at(side * w, 0.5, z1), at(side * w, top, z1 - 0.15), at(side * w, top, z0)], '#dfdbd0', across(side, 0))
    facing(k, 'plain', [at(-w, 0.5, z1), at(w, 0.5, z1), at(w, top, z1 - 0.15), at(-w, top, z1 - 0.15)], '#dfdbd0', across(0, 1))
    facing(k, 'plain', [at(-w, 0.5, z0), at(w, 0.5, z0), at(w, top, z0), at(-w, top, z0)], '#5b5a55', across(0, -1))
    facing(k, 'plain', [at(-w - 0.08, top, z0 - 0.3), at(w + 0.08, top, z0 - 0.3), at(w + 0.08, top + 0.05, z1), at(-w - 0.08, top + 0.05, z1)], colour, [0, 1, 0])
    for (const side of [-1, 1]) facing(k, 'plain', [at(side * (w + 0.01), 1.35, z0 + 0.15), at(side * (w + 0.01), 1.35, z1 - 0.3), at(side * (w + 0.01), 1.78, z1 - 0.34), at(side * (w + 0.01), 1.78, z0 + 0.15)], '#2b3338', across(side, 0))
  }
  if (mast) {
    limb(k, 'plain', at(0, 0.5, cabin ? 0.3 : 1.3), at(0, 5.2, cabin ? 0.1 : 1.1), 0.05 * size, 0.03 * size, '#a98a5e', 5)
    for (const end of [at(0, 1.48, 3.4), at(0.7, 0.8, -2.6), at(-0.7, 0.8, -2.6)]) limb(k, 'plain', at(0, 5.1, cabin ? 0.1 : 1.1), end, 0.012, 0.012, '#4a4a48', 3)
  }
}

export const harbour = (work: Work) => apart(work, 'own quay', (k) => waterside(k, work))

function waterside(k: Kit, { whole, detail }: Work) {
  const random = chance(1768)
  // the edge of the quay, its great stones, and what it is paved with
  k.box('ashlar', [FROM, SEA - 4, EDGE], [TO, TOP - 0.3, EDGE + 1], '#8a806c')
  k.box('ashlar', [FROM, TOP - 0.3, EDGE - 0.1], [TO, TOP + 0.02, EDGE + 0.9], '#a79b85', '')
  k.cap('paving', rect(FROM, EDGE + 0.9, TO, QUAY.v1), TOP, '#8f8778')
  // and over the water the old wall of the east side, with the way down between its houses
  for (const [a, b] of [[-46, -4.6], [3.4, 46]]) {
    k.box('ashlar', [a, SEA - 4, 58.5], [b, SEA + 2.6, 61.4], '#7d7462')
    k.box('ashlar', [a, SEA + 2.6, 58.5], [b, SEA + 2.9, 61.5], '#968c78', '')
    for (let u = a + 2; u < b; u += 5.5) k.box('boards', [u, SEA - 3, 61.4], [u + 0.28, SEA + 3.3, 61.75], '#4b4238')
  }
  for (let u = FROM + 4; u < TO; u += 9) turned(k, 'iron', u, EDGE + 0.6, [[0.2, TOP], [0.15, TOP + 0.08], [0.13, TOP + 0.42], [0.23, TOP + 0.5], [0.2, TOP + 0.6], [0, TOP + 0.64]], IRON, whole ? 10 : 6)
  for (let u = FROM + 8; u < TO; u += 18) { // ladders down to the water
    for (const d of [-0.22, 0.22]) k.box('iron', [u + d - 0.03, SEA - 1, EDGE - 0.2], [u + d + 0.03, TOP + 0.1, EDGE - 0.14], IRON, '')
    if (whole) for (let y = SEA; y < TOP; y += 0.3) k.box('iron', [u - 0.22, y, EDGE - 0.19], [u + 0.22, y + 0.035, EDGE - 0.15], IRON, '')
  }
  k.group = 'own boats'
  // at their moorings in staggered rows, the nearest to the quay first, and some tied up beside it
  const MOORED = 11
  for (let i = 0, n = whole ? 16 : detail.shadows ? 10 : 6; i < n; i++) {
    const tied = i >= MOORED
    const row = Math.floor(i / 3)
    const at: Spot = tied ? [(i - MOORED) * 16 - 2, EDGE - 3.4] : [32 + [0, 21, -24][i % 3] * (1 + row * 0.25) + row * 4, 181 - row * 20 - (i % 3) * 6]
    coble(k, at, (tied ? 1.57 : 2) + (random() - 0.5) * 0.3, 0.98 + random() * 0.2, BOATS[i % BOATS.length], i % 3 !== 1, i % 2 === 1)
  }
  if (!whole) return
  // what lies about on a quay: pots for lobsters, ropes, boxes for fish
  k.group = 'quay things'
  const pot = (u: number, y: number, v: number, turn: number) => {
    const [c, s] = [Math.cos(turn) * 0.34, Math.sin(turn) * 0.34]
    for (const end of [-1, 0, 1]) {
      const hoop = Array.from({ length: 7 }, (_, i): Point => [u + c * end + Math.cos(i / 6 * Math.PI) * -s * 0.72, y + Math.sin(i / 6 * Math.PI) * 0.36, v + s * end + Math.cos(i / 6 * Math.PI) * c * 0.72])
      hoop.slice(1).forEach((b, i) => limb(k, 'plain', hoop[i], b, 0.018, 0.018, '#3a5c78', 4))
    }
    for (const a of [0, 0.25, 0.5, 0.75, 1]) {
      const [x, h] = [Math.cos(a * Math.PI) * 0.72, Math.sin(a * Math.PI) * 0.36]
      limb(k, 'plain', [u - c - s * x, y + h, v - s + c * x], [u + c - s * x, y + h, v + s + c * x], 0.014, 0.014, '#9a7d55', 4)
    }
  }
  for (let i = 0; i < 15; i++) pot(32.4 + (i % 5) * 0.72 + random() * 0.08, TOP + Math.floor(i / 5) * 0.37, EDGE + 2.1 + (i % 2) * 0.06, Math.PI / 2 + (random() - 0.5) * 0.2)
  for (let i = 0; i < 6; i++) tube(k, 'plain', Array.from({ length: 13 }, (_, n) => ({ at: [38.6 + Math.cos(n / 12 * 6.283) * (0.46 - i * 0.03), TOP + 0.04 + i * 0.055, EDGE + 2 + Math.sin(n / 12 * 6.283) * (0.46 - i * 0.03)] as const, r: [0.03, 0.03] as const })), '#b99a63', 5, [0, 1, 0])
  for (let i = 0; i < 7; i++) k.box('plain', [26.6 + (i % 3) * 0.82, TOP + Math.floor(i / 3) * 0.27, EDGE + 1.7], [27.34 + (i % 3) * 0.82, TOP + 0.25 + Math.floor(i / 3) * 0.27, EDGE + 2.2], ['#2f6a8c', '#c8742e', '#d3cfc2'][i % 3])
}
