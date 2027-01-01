import type { Point, Spot } from './Faces'
import { wall, Walls } from './Walls'

/** How far a moulding stands out, and at what height, from its foot up. */
export type Profile = readonly (readonly [out: number, y: number])[]

export interface Cornice { closed?: boolean; /** What it is made of, and its colours, where it is not of the usual brown stone. */ finish?: string; colour?: string; gutter?: string; /** Sides without the row of small blocks. */ skip?: readonly number[] }
export interface Parapet {
  closed?: boolean
  /** A pierced finish, or null for solid stone. */
  style?: 'pierced' | 'baluster' | 'turned' | null
  h?: number
  colour?: string
  piers?: boolean
  inward?: number
  /** What its solid parts are made of. */
  finish?: string
  /** Whether it can be seen from behind, as from a roof or a camera over it. Always, but for the brown stone of Gleneagles, which was approved without. */
  back?: boolean
}

/** Moves the points of an outline outwards, or inwards for less than nothing, keeping its corners true. */
export function offset(outline: readonly Spot[], out: number, closed = true): Spot[] {
  const n = outline.length
  const facing = (p: Spot, q: Spot): Spot => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]
  }
  return outline.map((p, i) => {
    const before = closed || i > 0 ? outline[(i + n - 1) % n] : null
    const after = closed || i < n - 1 ? outline[(i + 1) % n] : null
    const n1 = before ? facing(before, p) : facing(p, after!)
    const n2 = after ? facing(p, after) : n1
    const f = out / Math.max(1 + n1[0] * n2[0] + n1[1] * n2[1], 0.3)
    return [p[0] + (n1[0] + n2[0]) * f, p[1] + (n1[1] + n2[1]) * f]
  })
}

/** Spots along an arc about a middle, from one angle to another in radians, the far side of the middle being 0. */
export const arc = ([u, v]: Spot, radius: number, from: number, to: number, steps: number): Spot[] => Array.from({ length: steps + 1 }, (_, i) => {
  const t = from + (to - from) * i / steps
  return [u + Math.sin(t) * radius, v + Math.cos(t) * radius]
})

const TEETH = 0.42
const DRESSED = '#a5957a'
const BLOCK = '#b3a284'

/** What a stone building is put together from: walls, mouldings, cornices and parapets. Metres; u and v on the plan, y up. */
export class Kit extends Walls {
  /** Draws a moulding along an outline. */
  sweep(finish: string, outline: readonly Spot[], profile: Profile, colour: string, closed = true) {
    const rings = profile.map(([out]) => offset(outline, out, closed))
    const n = outline.length
    const reach = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n
      const from = Math.abs(outline[i][0] + outline[i][1])
      const L = reach(outline[i], outline[j])
      for (let k = 1; k < profile.length; k++) {
        const [y0, y1] = [profile[k - 1][1], profile[k][1]]
        const [A, B] = [rings[k - 1], rings[k]]
        const h = Math.hypot(profile[k][0] - profile[k - 1][0], y1 - y0)
        const m0 = L - reach(A[i], A[j])
        const m1 = L - reach(B[i], B[j])
        const corner = ([u, v]: Spot, y: number): Point => [u, y, v]
        this.quad(finish, corner(A[j], y0), corner(A[i], y0), corner(B[i], y1), corner(B[j], y1), colour,
          [[from + m0 / 2, y0], [from + L - m0 / 2, y0], [from + L - m1 / 2, y0 + h], [from + m1 / 2, y0 + h]])
      }
    }
  }

  /** The block cornice below the slates: a bed mould, a row of small blocks, and a white gutter. */
  cornice(outline: readonly Spot[], y: number, { closed = true, skip = [], finish = 'stone', colour = DRESSED, gutter = '#d9d8d2' }: Cornice = {}) {
    this.sweep(finish, outline, [[0, y - 0.55], [0.1, y - 0.5], [0.1, y - 0.3], [0.42, y - 0.2], [0.46, y]], colour, closed)
    this.sweep('white', outline, [[0.44, y], [0.6, y + 0.05], [0.6, y + 0.2], [0.1, y + 0.22]], gutter, closed)
    if (!this.fine) return
    const n = outline.length
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      if (skip.includes(i)) continue
      const W = wall(outline[i], outline[(i + 1) % n])
      const count = Math.floor((W.length - 0.2) / TEETH)
      for (let k = 0; k < count; k++) {
        const s = (W.length - (count - 1) * TEETH) / 2 + k * TEETH
        this.face(finish, W, s - 0.1, s + 0.1, y - 0.46, y - 0.27, 0.3, finish === 'stone' ? BLOCK : colour)
        this.quad(finish, W.at(s + 0.1, y - 0.46, 0.1), W.at(s - 0.1, y - 0.46, 0.1), W.at(s - 0.1, y - 0.46, 0.3), W.at(s + 0.1, y - 0.46, 0.3), '#7d705b')
      }
    }
  }

  /** A stone parapet, solid or pierced. */
  parapet(outline: readonly Spot[], y: number, { closed = false, style = 'pierced', h = 0.95, colour = '#94876d', piers = true, inward = 0, finish = 'stone', back = finish !== 'stone' }: Parapet = {}) {
    const p = inward ? offset(outline, -inward, closed) : outline
    this.sweep(finish, p, [[0.05, y], [0.05, y + 0.14]], colour, closed)
    this.sweep(finish, p, [[-0.17, y + h - 0.16], [0.09, y + h - 0.16], [0.09, y + h], [-0.2, y + h], [-0.2, y + h - 0.16]], colour, closed)
    const n = p.length
    const deep = style === 'pierced' ? 0.72 : 0.78
    let run = 0
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const W = wall(p[i], p[(i + 1) % n])
      const from = piers ? 0 : run
      run += W.length
      const plate = (out: number) => this.quad(style ?? finish, W.at(W.length, y + 0.14, out), W.at(0, y + 0.14, out), W.at(0, y + h - 0.16, out), W.at(W.length, y + h - 0.16, out), colour,
        [[from + W.length, 0], [from, 0], [from, deep], [from + W.length, deep]])
      plate(0)
      if (style) plate(-0.14)
      if (back) {
        const behind = (y0: number, y1: number) => this.quad(finish, W.at(0, y0, -0.17), W.at(W.length, y0, -0.17), W.at(W.length, y1, -0.17), W.at(0, y1, -0.17), colour)
        behind(y - 0.02, style ? y + 0.14 : y + h - 0.16)
        if (piers) this.quad(finish, W.at(-0.16, y, -0.24), W.at(0.22, y, -0.24), W.at(0.22, y + h + 0.03, -0.24), W.at(-0.16, y + h + 0.03, -0.24), colour)
      }
      if (piers) this.block(finish, W, -0.16, 0.22, y, y + h + 0.03, -0.24, 0.1, colour, 'b')
    }
    if (piers && !closed) {
      const W = wall(p[n - 2], p[n - 1])
      this.block(finish, W, W.length - 0.22, W.length + 0.16, y, y + h + 0.03, -0.24, 0.1, colour, 'b')
    }
  }
}
