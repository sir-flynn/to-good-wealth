import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import type { Plan } from '../plan'

/** The middle of its pool. */
export const FOUNTAIN = [41.85, 138.6] as const
const STONE = '#a3957e'
const [U, V] = FOUNTAIN

/** Three scalloped bowls on fluted stems, in a round pool. */
export function fountain(k: Kit, at: Plan) {
  const y = at(U, V)
  k.lathe('stone', U, V, [[2.55, y - 0.3], [2.55, y + 0.4], [2.5, y + 0.46], [2.2, y + 0.46], [2.2, y + 0.1]], '#8b8173', 32)
  k.lathe('lead', U, V, [[2.22, y + 0.26], [0, y + 0.27]], '#6f8d98', 32)
  bowl(k, y + 1.27, 0.78, 0.15, y)
  bowl(k, y + 1.77, 0.5, 0.09, y + 1.2)
  bowl(k, y + 2.13, 0.33, 0.06, y + 1.7)
  k.lathe('stone', U, V, [[0.05, y + 2.05], [0.04, y + 2.34], [0, y + 2.36]], STONE, 8)
  const drip = chance(4)
  for (const [r, y0, y1, count] of [[0.36, 1.77, 2.12, 9], [0.53, 1.27, 1.75, 12], [0.82, 0.3, 1.26, 15]]) for (let i = 0; i < count; i++) {
    const t = drip() * 6.283
    const w = 0.002 + drip() * 0.004
    const [u, v] = [U + Math.sin(t) * r, V + Math.cos(t) * r]
    k.box('glassroof', [u - w, y + y0, v - w], [u + w, y + y1, v + w], '#eef6fb', 'tb')
  }
}

function bowl(k: Kit, y: number, r: number, stem: number, foot: number) {
  k.lathe('stone', U, V, [[stem * 1.5, foot], [stem, foot + 0.06], [stem, y - r * 0.62], [stem * 1.7, y - r * 0.55], [r * 0.55, y - r * 0.42], [r * 0.8, y - r * 0.2], [0, y - r * 0.12]], STONE, 24)
  // twelve petals round the rim
  const STEPS = 48
  const lip = (i: number, reach: number, h: number): Point => {
    const t = i / STEPS * 6.2832
    const c = Math.abs(Math.cos(t * 6)) ** 0.6
    const out = r * reach * (1 + 0.1 * (c - 0.4) * h)
    return [U + Math.sin(t) * out, y - r * 0.2 * (1 - h) + r * 0.09 * c * h, V + Math.cos(t) * out]
  }
  for (let i = 0; i < STEPS; i++) {
    k.quad('stone', lip(i, 0.8, 0), lip(i + 1, 0.8, 0), lip(i + 1, 1.03, 1), lip(i, 1.03, 1), STONE)
    k.quad('stone', lip(i, 1.03, 1), lip(i + 1, 1.03, 1), lip(i + 1, 0.86, 0.45), lip(i, 0.86, 0.45), STONE)
  }
}
