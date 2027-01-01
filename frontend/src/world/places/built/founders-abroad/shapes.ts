import type { Faces, Point, Spot } from '../../kit/building/Faces'
import type { Wall } from '../../kit/building/Walls'

// Small helps for building: walls with holes that are truly open, and straight bars between any two points.

export interface Hole { s0: number; s1: number; y0: number; y1: number }

/** A wall with holes cut through it, and the depth of the wall seen in each. */
export function pierced(k: Faces, finish: string, W: Wall, y0: number, y1: number, holes: readonly Hole[], colour: string, { out = 0, thick = 0, reveal = colour, jambs = finish } = {}) {
  const levels = [...new Set([y0, y1, ...holes.flatMap((hole) => [hole.y0, hole.y1])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b)
  const solid = (s0: number, s1: number, low: number, high: number) => {
    if (s1 - s0 > 0.001) k.quad(finish, W.at(s1, low, out), W.at(s0, low, out), W.at(s0, high, out), W.at(s1, high, out), colour, [[-s1, low], [-s0, low], [-s0, high], [-s1, high]])
  }
  for (let i = 0; i + 1 < levels.length; i++) {
    const [low, high] = [levels[i], levels[i + 1]]
    let s = 0
    for (const hole of holes.filter((each) => each.y0 < high - 0.001 && each.y1 > low + 0.001).sort((a, b) => a.s0 - b.s0)) {
      solid(s, hole.s0, low, high)
      s = hole.s1
    }
    solid(s, W.length, low, high)
  }
  if (!thick) return
  for (const { s0, s1, y0: low, y1: high } of holes) {
    const [front, back] = [out, out - thick]
    k.quad(jambs, W.at(s0, low, back), W.at(s0, low, front), W.at(s0, high, front), W.at(s0, high, back), reveal)
    k.quad(jambs, W.at(s1, low, front), W.at(s1, low, back), W.at(s1, high, back), W.at(s1, high, front), reveal)
    k.quad(jambs, W.at(s1, high, back), W.at(s0, high, back), W.at(s0, high, front), W.at(s1, high, front), reveal)
    k.quad(jambs, W.at(s1, low, front), W.at(s0, low, front), W.at(s0, low, back), W.at(s1, low, back), reveal)
  }
}

const unit = ([x, y, z]: Point): Point => {
  const l = Math.hypot(x, y, z) || 1
  return [x / l, y / l, z / l]
}
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** A straight square bar from one point to another, so wide and so high. */
export function strut(k: Faces, finish: string, a: Point, b: Point, wide: number, high: number, colour: string) {
  const way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  const side = unit(Math.abs(way[1]) > 0.98 ? [1, 0, 0] : cross(way, [0, 1, 0]))
  const up = cross(side, way)
  const at = (p: Point, s: number, t: number): Point => [p[0] + side[0] * s * wide / 2 + up[0] * t * high / 2, p[1] + side[1] * s * wide / 2 + up[1] * t * high / 2, p[2] + side[2] * s * wide / 2 + up[2] * t * high / 2]
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
  ring.forEach(([s, t], i) => {
    const [p, q] = ring[(i + 1) % 4]
    k.quad(finish, at(a, s, t), at(a, p, q), at(b, p, q), at(b, s, t), colour)
  })
  k.quad(finish, at(a, -1, 1), at(a, 1, 1), at(a, 1, -1), at(a, -1, -1), colour)
  k.quad(finish, at(b, -1, -1), at(b, 1, -1), at(b, 1, 1), at(b, -1, 1), colour)
}

/** A thin sloping blade: a roof with its top, its underside and all of its edges. Its edges run along u, each given by v and y, the one nearer to the viewer first. */
export function blade(k: Faces, [u0, u1]: Spot, [v1, y1]: Spot, [v0, y0]: Spot, thick: number, { top, under, edge, paint, below }: { top: string; under: string; edge: string; paint: string; below: string }) {
  const long = Math.hypot(v1 - v0, y1 - y0)
  const [a, b, c, d]: Point[] = [[u0, y1, v1], [u1, y1, v1], [u1, y0, v0], [u0, y0, v0]]
  const down = ([u, y, v]: Point): Point => [u, y - thick, v]
  k.quad(top, a, b, c, d, '#6e7787', [[u0, 0], [u1, 0], [u1, long], [u0, long]])
  k.quad(under, down(d), down(c), down(b), down(a), below, [[u0, long], [u1, long], [u1, 0], [u0, 0]])
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) k.quad(edge, down(p), down(q), q, p, paint)
}
