import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Stuff } from './bake'
import { put } from './house'
import { GOLDEN } from './measures'

// Furniture, each piece a few boxes or a turned shape. The colours are those of cloth and timber by day: the lamps do the rest.

type Span = readonly [from: number, to: number]
type At = readonly [u: number, v: number]
const DARK = '#2b2724'
const LINEN = '#e9e0cf'

/** A seat of blocks and cushions: `deep` is from its back to its front, and `turned` has its back to the glass. */
export function sofa(k: Kit, [u, v]: At, y: number, wide: number, deep: number, colour: string, light = colour, turned = false, pillows: readonly string[] = []) {
  const across = (a: number, b: number): Span => (turned ? [v + deep - b, v + deep - a] : [v + a, v + b])
  put(k, 'cloth', [u, u + wide], [y + 0.1, y + 0.36], across(0, deep), colour)
  put(k, 'cloth', [u, u + wide], [y + 0.36, y + 0.78], across(0, 0.24), colour)
  for (const side of [u, u + wide - 0.2]) put(k, 'cloth', [side, side + 0.2], [y + 0.3, y + 0.62], across(0, deep), colour)
  const n = Math.max(1, Math.round((wide - 0.4) / 0.95))
  const each = (wide - 0.4) / n
  for (let i = 0; i < n; i++) {
    const a = u + 0.2 + each * i
    put(k, 'cloth', [a + 0.02, a + each - 0.02], [y + 0.36, y + 0.48], across(0.24, deep + 0.03), light)
    put(k, 'cloth', [a + 0.04, a + each - 0.04], [y + 0.48, y + 0.86], across(0.22, 0.4), light)
  }
  pillows.forEach((each, i) => { const a = u + 0.3 + (wide - 1) * i / Math.max(1, pillows.length - 1); put(k, 'cloth', [a, a + 0.42], [y + 0.5, y + 0.88], across(0.4, 0.54), each) })
}

export function table(k: Kit, [u0, u1]: Span, [v0, v1]: Span, y: number, high: number, colour: string, stuff: Stuff = 'boards') {
  put(k, stuff, [u0, u1], [y + high - 0.06, y + high], [v0, v1], colour)
  for (const u of [u0 + 0.05, u1 - 0.1]) for (const v of [v0 + 0.05, v1 - 0.1]) put(k, 'bronze', [u, u + 0.05], [y, y + high - 0.06], [v, v + 0.05], DARK)
}

/** A chair at a table, which looks towards it: `side` is 1 where its back is to the glass. */
export function chair(k: Kit, [u, v]: At, y: number, side: 1 | -1, colour: string) {
  const back: Span = side > 0 ? [v + 0.38, v + 0.44] : [v, v + 0.06]
  put(k, 'cloth', [u, u + 0.46], [y + 0.42, y + 0.5], [v, v + 0.44], colour)
  put(k, 'cloth', [u, u + 0.46], [y + 0.5, y + 0.92], back, colour)
  for (const a of [u + 0.02, u + 0.4]) for (const b of k.fine ? [v + 0.02, v + 0.38] : [v + 0.2]) put(k, 'bronze', [a, a + 0.04], [y, y + 0.42], [b, b + 0.04], DARK)
}

/** A lamp with a drum for a shade, on a stem, or on a wire from the ceiling. */
export function drum(k: Kit, u: number, v: number, foot: number, y: number, r = 0.2, colour = '#ffdcae') {
  k.lathe('bronze', u, v, foot < y ? [[0.13, foot], [0.13, foot + 0.02], [0.015, foot + 0.03], [0.015, y]] : [[0.006, y], [0.006, foot]], '#3a322b', 6)
  k.lathe('lamp', u, v, [[r * 0.9, y], [r, y], [r * 0.8, y + r * 1.5], [0, y + r * 1.5]], colour, 10)
}

/** Something turned: a vase, a bowl, a stool, a round table. */
export const turned = (k: Kit, stuff: Stuff, [u, v]: At, y: number, profile: readonly (readonly [number, number])[], colour: string, sides = 10) => k.lathe(stuff, u, v, profile.map(([r, h]) => [r, y + h] as const), colour, k.fine ? sides : 5)
export const vase = (k: Kit, at: At, y: number, high: number, colour: string) => turned(k, 'tiles', at, y, [[high * 0.16, 0], [high * 0.3, high * 0.3], [high * 0.24, high * 0.62], [high * 0.1, high * 0.84], [high * 0.14, high], [0, high * 0.96]], colour)
export const bowl = (k: Kit, at: At, y: number, r: number, colour: string, holds?: string) => {
  turned(k, 'tiles', at, y, [[r * 0.4, 0], [r, r * 0.55], [r * 0.9, r * 0.55], [0, r * 0.3]], colour)
  if (holds) for (let i = 0; i < 5; i++) { const a = i * 1.26; turned(k, 'cloth', [at[0] + Math.cos(a) * r * 0.5, at[1] + Math.sin(a) * r * 0.5], y + r * 0.35, [[0, 0], [r * 0.3, r * 0.26], [0, r * 0.56]], holds, 6) }
}

/** A picture on the back wall, `v`, in a thin frame: blocks of colour of our own, each a part of its width and height. */
export function picture(k: Kit, [u0, u1]: Span, [y0, y1]: Span, v: number, ground: string, blocks: readonly (readonly [number, number, number, number, string])[], frame = '#3a2c22') {
  put(k, 'boards', [u0 - 0.05, u1 + 0.05], [y0 - 0.05, y1 + 0.05], [v, v + 0.05], frame)
  put(k, 'cloth', [u0, u1], [y0, y1], [v + 0.05, v + 0.06], ground)
  const [w, h] = [u1 - u0, y1 - y0]
  blocks.forEach(([a, b, c, d, colour], i) => put(k, 'cloth', [u0 + w * a, u0 + w * b], [y0 + h * c, y0 + h * d], [v + 0.06, v + 0.064 + i * 0.003], colour))
}

const SPINES = ['#8a4b36', '#c8b490', '#3f5560', '#6c6a4a', '#a98a5c', '#d8cdb8', '#4d3a42', '#b56f3d']
/** A run of books on a shelf, with gaps where something else stands. */
export function books(k: Kit, [u0, u1]: Span, y: number, v: number, fine: boolean, seed = 0) {
  const wide = fine ? 0.11 : 0.5
  for (let u = u0, i = seed; u + wide < u1; u += wide, i++) {
    if (i * 13 % 11 > 7) continue
    put(k, 'cloth', [u, u + wide * 0.94], [y, y + 0.2 + i * 7 % 5 * 0.025], [v + 0.06, v + 0.27], SPINES[i * 5 % SPINES.length])
  }
}
/** Shelves from the floor up, with a line of light under each. */
export function shelves(k: Kit, [u0, u1]: Span, [y0, y1]: Span, v: number, rows: number, fine: boolean, colour = '#5d4231') {
  const step = (y1 - y0) / rows
  put(k, 'walnut', [u0, u1], [y0, y1], [v, v + 0.03], '#4b3526')
  for (const u of [u0, (u0 + u1) / 2 - 0.02, u1 - 0.04]) put(k, 'boards', [u, u + 0.04], [y0, y1], [v, v + 0.34], colour)
  for (let i = 0; i <= rows; i++) {
    const y = y0 + step * i
    put(k, 'boards', [u0, u1], [y, y + 0.04], [v, v + 0.34], colour, '')
    if (i) put(k, 'lamp', [u0 + 0.06, u1 - 0.06], [y - 0.015, y], [v + 0.04, v + 0.06], '#ffbe7e', '')
    if (i === rows) continue
    const middle = (u0 + u1) / 2
    books(k, i % 2 ? [u0 + 0.08, middle - 0.3] : [u0 + 0.5, middle - 0.06], y + 0.04, v, fine, i * 3)
    books(k, i % 2 ? [middle + 0.45, u1 - 0.08] : [middle + 0.08, u1 - 0.6], y + 0.04, v, fine, i * 5 + 2)
    vase(k, [i % 2 ? middle + 0.24 : u0 + 0.28, v + 0.18], y + 0.04, 0.28, ['#d9d2c2', '#7d8f8a', '#b06a45'][i % 3])
    if (fine) bowl(k, [i % 2 ? middle - 0.16 : u1 - 0.3, v + 0.18], y + 0.04, 0.12, '#c9bda6')
  }
}

/** A cloth that hangs in soft folds, seen from both sides. */
export function curtain(k: Kit, [u0, u1]: Span, v: number, [y0, y1]: Span, fine: boolean, colour = '#e6dccb') {
  const n = Math.max(3, Math.round((u1 - u0) / (fine ? 0.11 : 0.42)))
  const w = (u1 - u0) / n
  for (let i = 0; i < n; i++) {
    const [a, b] = [u0 + w * i, u0 + w * (i + 1)]
    const [p, q] = [v - (i % 2) * 0.1, v - ((i + 1) % 2) * 0.1]
    k.quad('cloth', [a, y0, p], [b, y0, q], [b, y1, q], [a, y1, p], colour)
    k.quad('cloth', [b, y0, q], [a, y0, p], [a, y1, p], [b, y1, q], colour)
  }
}

/** A bed with its head to the wall `v`: a tall padded board, linen, pillows, a throw, and if asked four slim posts with a rail round the top. */
export function bed(k: Kit, [u0, u1]: Span, v: number, y: number, { board = '#9a8a74', throws = '#8d6a4a', posts = false }) {
  const n = 4
  for (let i = 0; i < n; i++) { const w = (u1 - u0 + 0.8) / n; put(k, 'cloth', [u0 - 0.4 + w * i + 0.015, u0 - 0.4 + w * (i + 1) - 0.015], [y + 0.1, y + 1.75], [v + 0.02, v + 0.15], board) }
  put(k, 'boards', [u0 - 0.06, u1 + 0.06], [y + 0.12, y + 0.32], [v + 0.15, v + 2.35], '#6f4f38')
  put(k, 'cloth', [u0, u1], [y + 0.32, y + 0.6], [v + 0.17, v + 2.3], LINEN)
  put(k, 'cloth', [u0 - 0.04, u1 + 0.04], [y + 0.42, y + 0.66], [v + 0.95, v + 2.33], '#ddd0b8')
  put(k, 'cloth', [u0 - 0.05, u1 + 0.05], [y + 0.43, y + 0.68], [v + 1.62, v + 2.1], throws)
  const wide = (u1 - u0) / 2
  for (const u of [u0, u0 + wide]) {
    put(k, 'cloth', [u + 0.08, u + wide - 0.08], [y + 0.6, y + 1.02], [v + 0.2, v + 0.4], '#f2ecdf')
    put(k, 'cloth', [u + 0.2, u + wide - 0.2], [y + 0.6, y + 0.94], [v + 0.4, v + 0.55], throws)
  }
  if (!posts) return
  const [a, b, c, d, top] = [u0 - 0.1, u1 + 0.04, v + 0.16, v + 2.34, y + 2.45]
  for (const u of [a, b]) for (const w of [c, d]) put(k, 'boards', [u, u + 0.07], [y, top], [w, w + 0.07], '#5d4231')
  for (const u of [a, b]) put(k, 'boards', [u, u + 0.07], [top, top + 0.07], [c, d + 0.07], '#5d4231', '')
  for (const w of [c, d]) put(k, 'boards', [a, b + 0.07], [top, top + 0.07], [w, w + 0.07], '#5d4231', '')
}

/** A plant for a pot: broad leaves like paddles on long stalks, which lean out all round. A metre and a half high. */
export function paddles(fine: boolean) {
  const random = chance(23)
  const [position, normal, color]: number[][] = [[], [], []]
  const [dark, pale] = [new Color('#2f4a26'), new Color('#7f9a55')]
  const n = fine ? 15 : 9
  for (let i = 0; i < n; i++) {
    const [a, t] = [i * GOLDEN, i / n]
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const [tall, lean, long, wide] = [0.35 + t * 0.75 + random() * 0.15, 0.3 - t * 0.16, 0.5 + random() * 0.16, 0.12 + random() * 0.03]
    const at = (out: number, y: number, side: number): Point => [c * out - s * side, y, s * out + c * side]
    /** So far along the leaf: it goes on up from its stalk and bends over at its end. */
    const leaf = (w: number, side: number) => at(lean + long * (0.35 * w + 0.4 * w * w), tall + long * (0.95 * w - 0.62 * w * w), side * wide * Math.sin(Math.min(1, w * 0.92 + 0.1) * Math.PI) ** 0.7)
    const add = (points: readonly Point[], light: number) => {
      for (const p of points) {
        position.push(...p)
        normal.push(c * 0.3, 0.75, s * 0.3 + 0.55)
        color.push(...dark.clone().lerp(pale, light).toArray())
      }
    }
    add([at(0, 0, -0.012), at(0, 0, 0.012), leaf(0, 0)], 0.5)
    const steps = fine ? 4 : 2
    for (let k = 0; k < steps; k++) for (const side of [-1, 1]) {
      const [p, q] = [k / steps, (k + 1) / steps]
      add([leaf(p, 0), leaf(p, side), leaf(q, side), leaf(p, 0), leaf(q, side), leaf(q, 0)], 0.2 + t * 0.4 + (side > 0 ? 0.25 : 0))
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}
