import type { Faces, Point, Spot } from '../../kit/building/Faces'

// Smooth things for a boat: walls and roofs that follow a curve and are lit as curves.

const CORNER = 0.8
/** The same outline clockwise as seen from above, without spots that lie on one another. */
export function clockwise(ring: readonly Spot[]): Spot[] {
  const own = ring.filter(([u, v], i) => Math.hypot(u - ring[(i + 1) % ring.length][0], v - ring[(i + 1) % ring.length][1]) > 0.03)
  const area = own.reduce((sum, [u, v], i) => sum + u * own[(i + 1) % own.length][1] - own[(i + 1) % own.length][0] * v, 0)
  return area < 0 ? own.reverse() : own
}

/** Which way each corner faces, for the side that comes before it and the one after. */
function facings(ring: readonly Spot[], closed: boolean) {
  const n = ring.length
  const sides = ring.map(([u, v], i): Spot => {
    const [p, q] = ring[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
    const long = Math.hypot(p - u, q - v) || 1
    return [(q - v) / long, -(p - u) / long]
  })
  if (!closed) sides[n - 1] = sides[n - 2]
  return ring.map((_, i) => {
    const [a, b] = [sides[closed ? (i + n - 1) % n : Math.max(0, i - 1)], sides[i]]
    const long = Math.hypot(a[0] + b[0], a[1] + b[1])
    const mid: Spot = long > 0.01 ? [(a[0] + b[0]) / long, (a[1] + b[1]) / long] : b
    return a[0] * b[0] + a[1] * b[1] > CORNER ? { mid, before: mid, after: mid } : { mid, before: a, after: b }
  })
}

/** An outline moved out by so much, or in for less than nothing. */
export const grown = (ring: readonly Spot[], out: number, closed = true): Spot[] => {
  const own = closed ? clockwise(ring) : ring
  return facings(own, closed).map(({ mid }, i) => [own[i][0] + mid[0] * out, own[i][1] + mid[1] * out])
}

/** A skin drawn round an outline, clockwise, by a profile of how far out and how high, from its foot up. `soft` rounds the profile as well. */
export function shell(k: Faces, finish: string, given: readonly Spot[], profile: readonly (readonly [out: number, y: number])[], colour: string, { closed = true, soft = false, floor = 0 } = {}) {
  const ring = closed ? clockwise(given) : given
  const face = facings(ring, closed)
  const bends = profile.slice(1).map(([out, y], i) => {
    const [dy, back] = [y - profile[i][1], profile[i][0] - out]
    const long = Math.hypot(dy, back) || 1
    return [dy / long, back / long] as const
  })
  const bend = (i: number, j: number) => {
    const [a, b] = [bends[Math.max(0, Math.min(bends.length - 1, j))], bends[i]]
    return soft ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const : b
  }
  let run = 0
  ring.forEach((a, i) => {
    if (!closed && i === ring.length - 1) return
    const next = (i + 1) % ring.length
    const b = ring[next]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let p = 0; p < bends.length; p++) {
      const [[o0, y0], [o1, y1]] = [profile[p], profile[p + 1]]
      const at = (spot: Spot, n: Spot, out: number, y: number): Point => [spot[0] + n[0] * out, y, spot[1] + n[1] * out]
      const lit = ([p0, q0]: Spot, [side, up]: readonly [number, number]): Point => [p0 * side, up, q0 * side]
      const [low, high] = [bend(p, p - 1), bend(p, p + 1)]
      k.quad(finish, at(b, face[next].mid, o0, y0), at(a, face[i].mid, o0, y0), at(a, face[i].mid, o1, y1), at(b, face[next].mid, o1, y1), colour,
        [[run + long, y0 - floor], [run, y0 - floor], [run, y1 - floor], [run + long, y1 - floor]], [lit(face[next].before, low), lit(face[i].after, low), lit(face[i].after, high), lit(face[next].before, high)])
    }
    run += long
  })
}

/** The underside of an outline that bulges everywhere. */
export function under(k: Faces, finish: string, given: readonly Spot[], y: number, colour: string) {
  const ring = clockwise(given)
  const n = ring.length
  // two sides of a boat face each other in the list, so strips across her are better than a fan
  for (let i = 0; i < n / 2 - 1; i++) {
    const [a, b, c, d] = [ring[i], ring[i + 1], ring[n - 2 - i], ring[n - 1 - i]]
    k.quad(finish, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], colour)
  }
}

/** A slab with its rim: top, side and underside. */
export function slab(k: Faces, ring: readonly Spot[], y0: number, y1: number, { side, top = side, below = side, colour, topColour = colour, belowColour = colour }: { side: string; top?: string; below?: string; colour: string; topColour?: string; belowColour?: string }) {
  shell(k, side, ring, [[0, y0], [0, y1]], colour)
  k.cap(top, clockwise(ring), y1, topColour)
  under(k, below, ring, y0, belowColour)
}
