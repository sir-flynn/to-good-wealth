import { Matrix4, Vector3 } from 'three'
import type { Finish } from './finish'
import type { Sculptor } from './Sculptor'

export type Span = readonly [from: number, to: number]

export interface BoxOptions {
  /** Softened edge width; 0 gives a plain twelve-triangle box. */
  bevel?: number
  matrix?: Matrix4
  /** Glow at the bottom and top, for light that falls off down a wall. */
  glow?: readonly [bottom: number, top: number]
}

const AXES = [0, 1, 2] as const

/** A box given by its extents, with an optional one-step bevel that shades as a rounded edge. */
export function box(s: Sculptor, x: Span, y: Span, z: Span, finish: Finish, options: BoxOptions = {}): void {
  const { bevel = 0, matrix, glow } = options
  const spans = [x, y, z] as const
  const cut = Math.min(bevel, ...spans.map(([from, to]) => (to - from) * 0.4))
  // corner(axis, signs) is the corner vertex belonging to the face that looks along that axis
  const ids = new Map<string, number>()
  const corner = (axis: number, signs: readonly number[]) => ids.get(axis + signs.join()) as number
  const signsList = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [a, b, c])))

  for (const signs of signsList) {
    for (const axis of AXES) {
      const at = AXES.map((k) => spans[k][signs[k] > 0 ? 1 : 0] - (k === axis ? 0 : signs[k] * cut))
      const position = new Vector3(at[0], at[1], at[2])
      const normal = new Vector3().setComponent(axis, signs[axis])
      if (matrix) {
        position.applyMatrix4(matrix)
        normal.transformDirection(matrix)
      }
      ids.set(axis + signs.join(), s.vertex(position, normal, finish, glow?.[signs[1] > 0 ? 1 : 0]))
    }
  }

  const facing = (flip: boolean, a: number, b: number, c: number, d: number) => (flip ? s.quad(d, c, b, a) : s.quad(a, b, c, d))
  const withSigns = (axis: number, sign: number, u: number, su: number, v: number, sv: number) => {
    const signs = [0, 0, 0]
    signs[axis] = sign
    signs[u] = su
    signs[v] = sv
    return signs
  }
  for (const axis of AXES) {
    const u = (axis + 1) % 3
    const v = (axis + 2) % 3
    for (const sign of [-1, 1]) {
      const at = (su: number, sv: number) => corner(axis, withSigns(axis, sign, u, su, v, sv))
      facing(sign < 0, at(-1, -1), at(1, -1), at(1, 1), at(-1, 1))
    }
    if (cut === 0) continue
    // the edges running along this axis join the faces looking along u and v
    for (const su of [-1, 1]) {
      for (const sv of [-1, 1]) {
        const low = withSigns(axis, -1, u, su, v, sv)
        const high = withSigns(axis, 1, u, su, v, sv)
        facing(su * sv < 0, corner(u, low), corner(v, low), corner(v, high), corner(u, high))
      }
    }
  }
  if (cut === 0) return
  for (const signs of signsList) {
    const [a, b, c] = AXES.map((axis) => corner(axis, signs))
    if (signs[0] * signs[1] * signs[2] > 0) s.triangle(a, b, c)
    else s.triangle(c, b, a)
  }
}
