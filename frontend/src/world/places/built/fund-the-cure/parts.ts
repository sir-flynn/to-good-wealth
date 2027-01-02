import { soffit } from '../../kit/building/classical'
import type { Point, Spot } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import type { Placing } from '../../kit/parts'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { BENDS, innerAt } from './measures'

/** An outline the way round that the kit wants it: clockwise from above. */
export function clockwise(ring: readonly Spot[]): Spot[] {
  const area = ring.reduce((sum, [u, v], i) => {
    const [a, b] = ring[(i + 1) % ring.length]
    return sum + u * b - a * v
  }, 0)
  return area < 0 ? [...ring].reverse() : [...ring]
}

/** A strip of one arm: so far from its inner face, from one place along it to another, bent where the arm is. `side` is -1 for the left arm. */
export function strip(side: number, near: number, far: number, from: number, to: number): Spot[] {
  const places = [from, ...BENDS.filter((v) => v > from + 0.01 && v < to - 0.01), to]
  return clockwise([...places.map((v): Spot => [side * (innerAt(v) + near), v]), ...places.toReversed().map((v): Spot => [side * (innerAt(v) + far), v])])
}

/** A box turned about its middle, `way` being where its depth points. */
export function turnedBox([u, v]: Spot, wide: number, deep: number, way = 0): Spot[] {
  const [c, s] = [Math.cos(way), Math.sin(way)]
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]): Spot => [u + a * wide / 2 * c + b * deep / 2 * s, v - a * wide / 2 * s + b * deep / 2 * c])
}

/** A solid over an outline. `open` leaves out its top, 't', and it has an underside only where asked, 'b'. */
export function solid(k: Kit, finish: string, outline: readonly Spot[], y0: number, y1: number, colour: string, faces = 't') {
  const ring = clockwise(outline)
  ring.forEach(([u, v], i) => {
    const [a, b] = ring[(i + 1) % ring.length]
    k.quad(finish, [a, y0, b], [u, y0, v], [u, y1, v], [a, y1, b], colour)
  })
  if (faces.includes('t')) k.cap(finish, ring, y1, colour)
  if (faces.includes('b')) soffit(k, finish, ring, y0, colour)
}

/** Lays a flat face that looks down. */
export const under = (k: Kit, finish: string, outline: readonly Spot[], y: number, colour: string) => soffit(k, finish, clockwise(outline), y, colour)

/** A post or a pole between any two points. */
export function rod(k: Kit, finish: string, a: Point, b: Point, radius: number, colour: string, sides = 6) {
  const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...way)
  const [x, y, z] = way.map((each) => each / long)
  // two directions square to it and to each other
  const side = Math.hypot(x, z) > 0.1 ? [z / Math.hypot(x, z), 0, -x / Math.hypot(x, z)] : [1, 0, 0]
  const up = [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]]
  const facing = (i: number): Point => {
    const [c, s] = [Math.cos(i / sides * Math.PI * 2), Math.sin(i / sides * Math.PI * 2)]
    return [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s]
  }
  const at = (p: Point, n: Point): Point => [p[0] + n[0] * radius, p[1] + n[1] * radius, p[2] + n[2] * radius]
  for (let i = 0; i < sides; i++) {
    const [m, n] = [facing(i), facing(i + 1)]
    k.quad(finish, at(a, m), at(a, n), at(b, n), at(b, m), colour, undefined, [m, n, n, m])
  }
}

/** A tube along a line of points, smooth all along. */
export function tube(k: Kit, finish: string, line: readonly Point[], radius: number, colour: string, sides = 8) {
  const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const unit = (a: Point): Point => {
    const long = Math.hypot(...a) || 1
    return [a[0] / long, a[1] / long, a[2] / long]
  }
  const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  let run = 0
  const rings = line.map((p, i) => {
    const way = unit(less(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)]))
    const side = unit(cross(Math.abs(way[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], way))
    const up = cross(way, side)
    if (i) run += Math.hypot(...less(p, line[i - 1]))
    return { run, spots: Array.from({ length: sides + 1 }, (_, n) => {
      const [c, s] = [Math.cos(n / sides * Math.PI * 2), Math.sin(n / sides * Math.PI * 2)]
      const facing: Point = [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s]
      return { facing, at: [p[0] + facing[0] * radius, p[1] + facing[1] * radius, p[2] + facing[2] * radius] as Point }
    }) }
  })
  for (let i = 0; i + 1 < rings.length; i++) for (let n = 0; n < sides; n++) {
    const [a, b, c, d] = [rings[i].spots[n], rings[i].spots[n + 1], rings[i + 1].spots[n + 1], rings[i + 1].spots[n]]
    k.quad(finish, a.at, b.at, c.at, d.at, colour, [[n, rings[i].run], [n + 1, rings[i].run], [n + 1, rings[i + 1].run], [n, rings[i + 1].run]], [a.facing, b.facing, c.facing, d.facing])
  }
}

/** Builds with a kit of its own, for what must not throw a shadow or has to be drawn after the rest: glass, and rooms behind it. */
export function apart({ to, random, detail }: Work, about: Omit<Placing, 'finish' | 'name' | 'frame'>, name: string, draw: (k: Kit) => void) {
  const k = new Kit(random)
  k.fine = detail.mouldings
  k.group = name
  draw(k)
  for (const { group, finish, shape } of k.raise()) to.add(shape, { name: `${group} ${finish}`, frame: 'building', finish, ...about })
}

/** The glow about lamps whose glass is built already, and their light on the ground below them. */
export function glows({ to }: Work, lamps: readonly { u: number; v: number; y: number; wide: number; reach: number }[], ground: number, name: string) {
  to.crowd(to.shape('soft glow', () => shapeOf({ position: values([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3) })), lamps.filter(({ wide }) => wide).map(({ u, v, y, wide }) => ({ at: [u, y, v], size: wide })), { name: `${name} glow`, frame: 'building', finish: 'lampGlow' })
  const [position, across]: number[][] = [[], []]
  for (const { u, v, reach } of lamps) for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) {
    position.push(u + a * reach, ground + 0.03, v + b * reach)
    across.push(a, b)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: `${name} lamp light`, frame: 'building', finish: 'lampLight' })
}
