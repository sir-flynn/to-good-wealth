import type { Point, Spot } from '../building/Faces'
import type { Kit } from '../building/Kit'
import type { Ground } from './survey'

/** A line that turns by less than this is a curve, and is lit as one; more is a corner. The cosine of 30 degrees. */
const CORNER = 0.866

/**
 * A clipped hedge, a garden wall or a railing along a line of x, z, x, z, whole round its corners and following the ground a step at a time.
 * It is smooth where the line bends and sharp at its corners. A line that ends where it begins is a ring.
 */
export function alongLine(k: Kit, finish: string, line: readonly number[], ground: Ground, { high = 1.3, thick = 0.8, colour = '#4f6126', step = 6, foot = 0.4 } = {}) {
  const spots = Array.from({ length: line.length >> 1 }, (_, i) => [line[i * 2], line[i * 2 + 1]] as const).filter(([x, z], i, all) => !i || Math.hypot(x - all[i - 1][0], z - all[i - 1][1]) > 0.05)
  if (spots.length < 2) return
  const last = spots.length - 1
  const ring = last > 2 && Math.hypot(spots[0][0] - spots[last][0], spots[0][1] - spots[last][1]) < 0.05
  const ways = spots.slice(1).map(([x, z], i) => {
    const [dx, dz] = [x - spots[i][0], z - spots[i][1]]
    const long = Math.hypot(dx, dz)
    return [dx / long, dz / long, long] as const
  })
  const before = (i: number) => ways[i ? i - 1 : ring ? ways.length - 1 : 0]
  const after = (i: number) => ways[i < last ? i : ring ? 0 : last - 1]
  /** From each spot to its corner on the right: as far out as both sides need, but never a spike. */
  const corners = spots.map((_, i) => {
    const [[p, q], [r, s]] = [before(i), after(i)]
    const [x, z] = [-(q + s), p + r]
    const long = Math.max(0.6, Math.hypot(x, z))
    const out = thick / 2 / Math.max(0.45, long / 2)
    return [x / long * out, z / long * out] as const
  })
  /** The way its right side faces at a spot, for the piece that is asking. */
  const faces = (i: number, [p, q]: readonly [number, number, number]): Spot => {
    const [[a, b], [c, d]] = [before(i), after(i)]
    if (a * c + b * d < CORNER) return [-q, p]
    const long = Math.hypot(a + c, b + d)
    return [-(b + d) / long, (a + c) / long]
  }
  const up = (y: number) => (finish === 'railing' ? y / high : y) // a railing is drawn from nought at its foot to one at its top
  let run = 0
  ways.forEach((way, i) => {
    const long = way[2]
    const pieces = Math.ceil(long / step)
    const mix = (a: number, b: number, t: number) => a + (b - a) * t
    const at = (n: number, side: number, y: number): Point => {
      const t = n / pieces
      const [x, z] = [mix(spots[i][0], spots[i + 1][0], t), mix(spots[i][1], spots[i + 1][1], t)]
      return [x + side * mix(corners[i][0], corners[i + 1][0], t), ground(x, z) + y, z + side * mix(corners[i][1], corners[i + 1][1], t)]
    }
    const [from, to] = [faces(i, way), faces(i + 1, way)]
    const facing = (n: number, side: number): Point => {
      const [x, z] = [mix(from[0], to[0], n / pieces), mix(from[1], to[1], n / pieces)]
      const whole = Math.hypot(x, z) * side
      return [x / whole, 0, z / whole]
    }
    for (let n = 0; n < pieces; n++) {
      const [s0, s1] = [run + long * n / pieces, run + long * (n + 1) / pieces]
      const [a, b, c, d] = [facing(n, 1), facing(n + 1, 1), facing(n, -1), facing(n + 1, -1)]
      k.quad(finish, at(n, 1, -foot), at(n + 1, 1, -foot), at(n + 1, 1, high), at(n, 1, high), colour, [[s0, up(-foot)], [s1, up(-foot)], [s1, up(high)], [s0, up(high)]], [a, b, b, a])
      k.quad(finish, at(n + 1, -1, -foot), at(n, -1, -foot), at(n, -1, high), at(n + 1, -1, high), colour, [[s1, up(-foot)], [s0, up(-foot)], [s0, up(high)], [s1, up(high)]], [d, c, c, d])
      k.quad(finish, at(n, 1, high), at(n + 1, 1, high), at(n + 1, -1, high), at(n, -1, high), colour, [[s0, 0], [s1, 0], [s1, thick], [s0, thick]])
    }
    if (!i && !ring) k.quad(finish, at(0, -1, -foot), at(0, 1, -foot), at(0, 1, high), at(0, -1, high), colour)
    if (i === ways.length - 1 && !ring) k.quad(finish, at(pieces, 1, -foot), at(pieces, -1, -foot), at(pieces, -1, high), at(pieces, 1, high), colour)
    run += long
  })
}
