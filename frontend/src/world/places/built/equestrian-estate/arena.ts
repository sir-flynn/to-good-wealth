import type { Point, Spot } from '../../kit/building/Faces'
import { type Wall, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { ARENA, MIDDLE, WHITE } from './measures'
import { bar, pole } from './shapes'
import { shade } from './tones'

/** Posts with level rails from one spot to the next, following the ground. */
export function fence({ k, at }: Work, line: readonly Spot[], { high, rails, every, colour, finish = 'painted', post = 0.11, lowest = 0.5 }: { high: number; rails: number; every: number; colour: string; finish?: string; post?: number; lowest?: number }) {
  line.slice(1).forEach((b, i) => {
    const a = line[i]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const many = Math.max(1, Math.round(long / every))
    const spot = (n: number): Spot => [a[0] + (b[0] - a[0]) * n / many, a[1] + (b[1] - a[1]) * n / many]
    for (let n = i ? 1 : 0; n <= many; n++) {
      const [u, v] = spot(n)
      const [y, h] = [at(u, v), post / 2]
      k.box(finish, [u - h, y - 0.3, v - h], [u + h, y + high + 0.06, v + h], colour)
    }
    for (let n = 0; n < many; n++) {
      const [p, q] = [spot(n), spot(n + 1)]
      for (let r = 0; r < rails; r++) {
        const y = high * (lowest + (1 - lowest) * (rails > 1 ? r / (rails - 1) : 1)) - 0.06
        bar(k, finish, [p[0], at(...p) + y, p[1]], [q[0], at(...q) + y, q[1]], 0.05, 0.13, colour, [0, 1, 0], false)
      }
    }
  })
}

type Stroke = readonly [x0: number, y0: number, x1: number, y1: number]
/** Letters as strokes on a board one wide and 1.4 high. */
const LETTERS: Record<string, readonly Stroke[]> = {
  A: [[0.1, 0, 0.5, 1.4], [0.5, 1.4, 0.9, 0], [0.24, 0.48, 0.76, 0.48]],
  B: [[0.15, 0, 0.15, 1.4], [0.15, 1.4, 0.65, 1.4], [0.65, 1.4, 0.82, 1.2], [0.82, 1.2, 0.82, 0.95], [0.82, 0.95, 0.65, 0.76], [0.15, 0.76, 0.65, 0.76], [0.65, 0.76, 0.88, 0.5], [0.88, 0.5, 0.88, 0.22], [0.88, 0.22, 0.65, 0], [0.65, 0, 0.15, 0]],
  C: [[0.88, 1.2, 0.68, 1.4], [0.68, 1.4, 0.36, 1.4], [0.36, 1.4, 0.14, 1.12], [0.14, 1.12, 0.14, 0.28], [0.14, 0.28, 0.36, 0], [0.36, 0, 0.68, 0], [0.68, 0, 0.88, 0.2]],
  E: [[0.15, 0, 0.15, 1.4], [0.15, 1.4, 0.88, 1.4], [0.15, 0.72, 0.75, 0.72], [0.15, 0, 0.88, 0]],
  F: [[0.15, 0, 0.15, 1.4], [0.15, 1.4, 0.88, 1.4], [0.15, 0.72, 0.75, 0.72]],
  H: [[0.12, 0, 0.12, 1.4], [0.88, 0, 0.88, 1.4], [0.12, 0.7, 0.88, 0.7]],
  K: [[0.15, 0, 0.15, 1.4], [0.15, 0.55, 0.88, 1.4], [0.38, 0.82, 0.9, 0]],
  M: [[0.08, 0, 0.08, 1.4], [0.08, 1.4, 0.5, 0.5], [0.5, 0.5, 0.92, 1.4], [0.92, 1.4, 0.92, 0]],
}

/** A white block on a post with its letter on all four sides, so that rider and judge both read it. */
function marker({ k }: Work, letter: string, [u, v]: Spot, foot: number, y: number) {
  const half = 0.31
  const high = 0.72
  k.box('painted', [u - 0.05, foot - 0.2, v - 0.05], [u + 0.05, y, v + 0.05], WHITE)
  k.box('painted', [u - half, y, v - half], [u + half, y + high, v + half], WHITE, '')
  k.box('painted', [u - half - 0.03, y + high, v - half - 0.03], [u + half + 0.03, y + high + 0.04, v + half + 0.03], shade(WHITE, 0.9), '')
  const corners = rect(u - half, v - half, u + half, v + half)
  const size = 0.4
  corners.forEach((from, i) => {
    const W: Wall = wall(from, corners[(i + 1) % 4])
    LETTERS[letter].forEach(([x0, y0, x1, y1], n) => {
      const at = (x: number, h: number): Spot => [half + size / 2 - x * size, y + 0.08 + h * size]
      const [[s0, h0], [s1, h1]] = [at(x0, y0), at(x1, y1)]
      const long = Math.hypot(s1 - s0, h1 - h0)
      const [p, q] = [(s1 - s0) / long, (h1 - h0) / long]
      const T = 0.04
      const out = 0.006 + n * 0.0006
      const spot = (along: number, aside: number): Point => W.at(s0 + p * along - q * aside, h0 + q * along + p * aside, out)
      const four = [spot(-T * 0.7, -T), spot(long + T * 0.7, -T), spot(long + T * 0.7, T), spot(-T * 0.7, T)]
      k.quad('gloss', four[3], four[2], four[1], four[0], '#15161a')
    })
  })
}

interface Jump { at: Spot; turn: number; colour: string; /** Height and depth of each pole. */ poles: readonly (readonly [y: number, z: number])[]; wings: readonly number[]; filler?: string }
/** The red one is in the air as somebody arrives. Each faces the way it is ridden. */
export const JUMPS: readonly Jump[] = [
  { at: [15.5, 26.6], turn: 1.02, colour: '#a8322c', poles: [[0.35, 0.7], [0.78, 0.7], [1.2, 0.7], [1.2, -0.7]], wings: [0.7, -0.7] },
  { at: [28.5, 20.6], turn: 2.1, colour: '#2f4f8f', poles: [[0.78, 0], [1.1, 0]], wings: [0], filler: '#26314d' },
  { at: [6.6, 20.2], turn: -0.5, colour: '#2f7048', poles: [[0.38, 0], [0.74, 0], [1.1, 0]], wings: [0] },
]

function jump({ k }: Work, { at: [u, v], turn, colour, poles, wings, filler }: Jump, y: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const spot = (x: number, h: number, z: number): Point => [u + x * c + z * s, y + h, v - x * s + z * c]
  const HALF = 1.8
  const sides = k.fine ? 8 : 5
  const bands = k.fine ? 7 : 5
  for (const [h, z] of poles) for (let i = 0; i < bands; i++) {
    const x = (n: number) => -HALF + n / bands * HALF * 2
    pole(k, 'gloss', spot(x(i), h, z), spot(x(i + 1), h, z), 0.05, i % 2 ? WHITE : colour, sides)
  }
  for (const z of wings) for (const side of [-1, 1]) {
    const x = (out: number) => side * (HALF + 0.06 + out)
    for (const [out, high] of [[0, 1.6], [0.78, 1.15]]) bar(k, 'painted', spot(x(out), 0, z), spot(x(out), high, z), 0.09, 0.09, WHITE, [s, 0, c])
    for (const [a, b] of [[1.5, 1.05], [1.15, 0.8], [0.8, 0.55], [0.45, 0.3]]) bar(k, 'painted', spot(x(0), a, z), spot(x(0.78), b, z), 0.03, 0.09, a === 1.15 || a === 0.45 ? colour : WHITE)
    for (const out of [0.02, 0.76]) bar(k, 'painted', spot(x(out), 0.05, z - 0.38), spot(x(out), 0.05, z + 0.38), 0.09, 0.09, WHITE)
  }
  if (!filler) return
  for (const z of [-0.07, 0.07]) {
    const [a, b] = z > 0 ? [-HALF + 0.1, HALF - 0.1] : [HALF - 0.1, -HALF + 0.1]
    k.quad('gloss', spot(a, 0.02, z), spot(b, 0.02, z), spot(b, 0.6, z), spot(a, 0.6, z), filler)
    for (const x of [-1.1, 0, 1.1]) { // three white diamonds on it
      const d = z > 0 ? 0.02 : -0.02
      const w = z > 0 ? 0.2 : -0.2
      k.quad('gloss', spot(x, 0.1, z + d), spot(x + w, 0.31, z + d), spot(x, 0.52, z + d), spot(x - w, 0.31, z + d), WHITE)
    }
  }
  k.quad('gloss', spot(-HALF + 0.1, 0.6, 0.07), spot(HALF - 0.1, 0.6, 0.07), spot(HALF - 0.1, 0.6, -0.07), spot(-HALF + 0.1, 0.6, -0.07), shade(filler, 1.3))
}

/** Where its sand lies. */
export const sandAt = ({ at }: Work) => at(...MIDDLE) + 0.07

export function arena(work: Work) {
  const { k, at } = work
  const { left, right, back, front } = ARENA
  const y = sandAt(work)
  k.group = 'own arena'
  const metres = ([u, v]: Spot): Spot => [u - left, v - back]
  const four: Spot[] = [[left, front], [right, front], [right, back], [left, back]]
  const point = ([u, v]: Spot): Point => [u, y, v]
  k.quad('sand', point(four[0]), point(four[1]), point(four[2]), point(four[3]), '#cdb07a', four.map(metres))
  // boards on edge keep the sand in, inside and outside the posts
  const outline: Spot[] = rect(left, back, right, front)
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % 4]
    bar(k, 'boards', [a[0], y + 0.02, a[1]], [b[0], y + 0.02, b[1]], 0.07, 0.34, '#6b6456')
  })
  const rail = (line: readonly Spot[]) => fence(work, line, { high: 1.28, rails: 2, every: 2.5, colour: WHITE, lowest: 0.52 })
  const gate = MIDDLE[1]
  rail([[left, gate - 2], [left, back], [right, back], [right, front], [left, front], [left, gate + 2]])
  // the gate at A stands open
  const turn = 0.45
  const hinge: Spot = [left, gate - 2]
  const end: Spot = [left - Math.cos(turn) * 3.4, gate - 2 - Math.sin(turn) * 3.4]
  fence(work, [hinge, end], { high: 1.24, rails: 4, every: 3.5, colour: WHITE, lowest: 0.16, post: 0.09 })
  const quarter = 14
  const middle = MIDDLE[0]
  for (const [letter, u] of [['K', -quarter], ['E', 0], ['H', quarter]] as const) marker(work, letter, [middle + u, back - 0.45], at(middle + u, back), y + 1.36)
  for (const [letter, u] of [['F', -quarter], ['B', 0], ['M', quarter]] as const) marker(work, letter, [middle + u, front + 0.5], at(middle + u, front), y + 0.1)
  marker(work, 'A', [left - 0.55, gate + 3.1], at(left, gate), y + 0.5)
  marker(work, 'C', [right + 0.5, gate], at(right, gate), y + 1.36)
  for (const each of JUMPS) jump(work, each, y)
}
