import { Vector3 } from 'three'
import type { Finish } from '../sculpt/finish'
import type { Sculptor } from '../sculpt/Sculptor'
import type { Span } from '../sculpt/box'

export interface CurvedPanel {
  /** From the middle of the drum to the back of the panel and to its face. */
  depth: Span
  y: Span
  /** Radians either way from the front, which looks along +z. */
  arc: Span
  steps: number
  finish: Finish
}

/** A flat-faced panel bent round an upright drum: its face, its four edges, and nothing at the back. */
export function curvedPanel(s: Sculptor, { depth: [back, front], y: [low, high], arc: [from, to], steps, finish }: CurvedPanel): void {
  const point = (r: number, y: number, a: number) => new Vector3(Math.sin(a) * r, y, Math.cos(a) * r)
  const face = (corners: [Vector3, Vector3, Vector3, Vector3], normals: [Vector3, Vector3]) => {
    const [a, b, c, d] = corners.map((corner, i) => s.vertex(corner, normals[i === 0 || i === 3 ? 0 : 1], finish))
    s.quad(a, b, c, d)
  }
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i, i + 1].map((step) => from + ((to - from) * step) / steps)
    face([point(front, low, a), point(front, low, b), point(front, high, b), point(front, high, a)], [point(1, 0, a), point(1, 0, b)])
    const [up, down] = [new Vector3(0, 1, 0), new Vector3(0, -1, 0)]
    face([point(front, high, a), point(front, high, b), point(back, high, b), point(back, high, a)], [up, up])
    face([point(back, low, a), point(back, low, b), point(front, low, b), point(front, low, a)], [down, down])
  }
  for (const [a, side] of [[from, -1], [to, 1]] as const) {
    const normal = new Vector3(Math.cos(a) * side, 0, -Math.sin(a) * side)
    const [inner, outer] = side < 0 ? [back, front] : [front, back]
    face([point(inner, low, a), point(outer, low, a), point(outer, high, a), point(inner, high, a)], [normal, normal])
  }
}
