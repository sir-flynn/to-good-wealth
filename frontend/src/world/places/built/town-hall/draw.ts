import { ShapeUtils, Vector2 } from 'three'
import type { Faces, Point, Spot } from '../../kit/building/Faces'
import type { Wall } from '../../kit/building/Walls'
import { Kit } from '../../kit/building/Kit'
import { type Shape, shapeOf } from '../../kit/shape'
import type { Work } from '../kind'

// Shapes that the kit has no name for: plates of any outline, smooth turned things and limbs.

const TAU = Math.PI * 2

/** Four corners in order round a face, whichever way they run: it is seen from the side that `way` points to. */
export function facing(k: Faces, finish: string, [a, b, c, d]: readonly [Point, Point, Point, Point], colour: string, way: Point, metres?: readonly [Spot, Spot, Spot, Spot]) {
  const [p, q] = [b, d].map((each): Point => [each[0] - a[0], each[1] - a[1], each[2] - a[2]])
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  if (n[0] * way[0] + n[1] * way[1] + n[2] * way[2] >= 0) k.quad(finish, a, b, c, d, colour, metres)
  else k.quad(finish, b, a, d, c, colour, metres && [metres[1], metres[0], metres[3], metres[2]])
}

const area = (ring: readonly Spot[]) => ring.reduce((sum, [s, y], i) => {
  const [p, q] = ring[(i + 1) % ring.length]
  return sum + s * q - p * y
}, 0) / 2

export interface Plate { /** The colour of its edges, and of the edges of its holes. */ edge?: string; /** Whether its back is seen as well. */ back?: boolean; /** Leaves out the outer edges. */ bare?: boolean }

/** A flat piece of any outline, with holes, between two depths before a wall. Its outline is along the wall and by height. */
export function plate(k: Faces, finish: string, W: Wall, outline: readonly Spot[], holes: readonly (readonly Spot[])[], inner: number, outer: number, colour: string, { edge = colour, back = false, bare = false }: Plate = {}) {
  const all = [outline, ...holes].flat()
  const points = (ring: readonly Spot[]) => ring.map(([s, y]) => new Vector2(s, y))
  for (const face of ShapeUtils.triangulateShape(points(outline), holes.map(points))) {
    let [a, b, c] = face.map((i) => all[i])
    if (area([a, b, c]) > 0) [b, c] = [c, b]
    k.tri(finish, W.at(...a, outer), W.at(...b, outer), W.at(...c, outer), colour)
    if (back) k.tri(finish, W.at(...a, inner), W.at(...c, inner), W.at(...b, inner), colour)
  }
  for (const ring of bare ? holes : [outline, ...holes]) {
    const out = Math.sign(area(ring)) * (ring === outline ? 1 : -1)
    ring.forEach(([s, y], i) => {
      const [p, q] = ring[(i + 1) % ring.length]
      const [ds, dy] = [(q - y) * out, (s - p) * out]
      facing(k, finish, [W.at(s, y, outer), W.at(p, q, outer), W.at(p, q, inner), W.at(s, y, inner)], edge, [W.way[0] * ds, dy, W.way[1] * ds])
    })
  }
}

/** The outline of a round-headed opening. */
export const arched = (s: number, w: number, y0: number, spring: number, steps = 10): Spot[] => [[s - w / 2, y0], [s + w / 2, y0], ...Array.from({ length: steps + 1 }, (_, i): Spot => [s + Math.cos(i / steps * Math.PI) * w / 2, spring + Math.sin(i / steps * Math.PI) * w / 2])]
/** And of one with a pointed head, as churches have. */
export const pointed = (s: number, w: number, y0: number, spring: number, steps = 4): Spot[] => {
  const side = Array.from({ length: steps + 1 }, (_, i): Spot => [w / 2 - w * (1 - Math.cos(i / steps * Math.PI / 3)), spring + Math.sin(i / steps * Math.PI / 3) * w])
  return [[s - w / 2, y0], [s + w / 2, y0], ...side.map(([x, y]): Spot => [s + x, y]), ...side.slice(0, -1).reverse().map(([x, y]): Spot => [s - x, y])]
}
export const ellipse = (s: number, y: number, a: number, b: number, steps = 16): Spot[] => Array.from({ length: steps }, (_, i) => [s + Math.cos(i / steps * TAU) * a, y + Math.sin(i / steps * TAU) * b])
export const block = (s0: number, y0: number, s1: number, y1: number): Spot[] => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]

/** A ring of stone between two outlines that have as many points. */
export function band(k: Faces, finish: string, W: Wall, inner: readonly Spot[], outer: readonly Spot[], back: number, front: number, colour: string, edge = colour) {
  inner.forEach((a, i) => {
    const j = (i + 1) % inner.length
    const [b, c, d] = [inner[j], outer[j], outer[i]]
    const [f, n] = W.facing
    facing(k, finish, [W.at(...a, front), W.at(...b, front), W.at(...c, front), W.at(...d, front)], colour, [f, 0, n])
    const mid: Spot = [(a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2]
    facing(k, finish, [W.at(...a, front), W.at(...b, front), W.at(...b, back), W.at(...a, back)], edge, [W.way[0] * mid[0], mid[1], W.way[1] * mid[0]])
    facing(k, finish, [W.at(...d, front), W.at(...c, front), W.at(...c, back), W.at(...d, back)], colour, [-W.way[0] * mid[0], -mid[1], -W.way[1] * mid[0]])
  })
}

/** Something turned on a lathe and lit as round, where the kit's has flat sides. */
export function turned(k: Faces, finish: string, u: number, v: number, profile: readonly (readonly [radius: number, y: number])[], colour: string, sides = 16, from = 0) {
  for (let n = 1; n < profile.length; n++) {
    const [[r0, y0], [r1, y1]] = [profile[n - 1], profile[n]]
    const long = Math.hypot(r1 - r0, y1 - y0) || 1
    const [out, up] = [(y1 - y0) / long, (r0 - r1) / long]
    for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map((each) => from + each / sides * TAU)
      const at = (r: number, y: number, t: number): Point => [u + r * Math.sin(t), y, v + r * Math.cos(t)]
      const way = (t: number): Point => [Math.sin(t) * out, up, Math.cos(t) * out]
      const metres = [[a * r0, y0], [b * r0, y0], [b * r1, y1], [a * r1, y1]] as const
      if (r0 < 1e-3) k.quad(finish, at(r1, y1, a), at(0, y0, a), at(r1, y1, b), at(r1, y1, b), colour, undefined, [way(a), way(a), way(b), way(b)])
      else k.quad(finish, at(r0, y0, a), at(r0, y0, b), at(r1, y1, b), at(r1, y1, a), colour, metres, [way(a), way(b), way(b), way(a)])
    }
  }
}

/** A tube through rings that each have a middle and two radii, across and along, lit as round: bodies, sleeves, fish. Its ends are closed. */
export function tube(k: Faces, finish: string, rings: readonly { at: Point; r: Spot; /** The way its second radius goes. */ along?: Point }[], colour: string | ((n: number) => string), sides = 8, cross: Point = [1, 0, 0]) {
  const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const times = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a: Point): Point => {
    const long = Math.hypot(...a) || 1
    return [a[0] / long, a[1] / long, a[2] / long]
  }
  const last = rings.length - 1
  const way = unit(sub(rings[last].at, rings[0].at))
  const side = unit(sub(cross, way.map((each) => each * (cross[0] * way[0] + cross[1] * way[1] + cross[2] * way[2])) as unknown as Point))
  const deep = times(way, side)
  const skin = rings.map(({ at, r: [a, b] }) => Array.from({ length: sides + 1 }, (_, i) => {
    const [c, s] = [Math.cos(i / sides * TAU), Math.sin(i / sides * TAU)]
    const p = [0, 1, 2].map((n) => at[n] + side[n] * c * a + deep[n] * s * b) as unknown as Point
    return { p, n: unit([0, 1, 2].map((n) => side[n] * c / Math.max(a, 0.01) + deep[n] * s / Math.max(b, 0.01)) as unknown as Point) }
  }))
  for (let n = 0; n < last; n++) {
    const tone = typeof colour === 'string' ? colour : colour(n)
    for (let i = 0; i < sides; i++) {
      const four = [skin[n][i], skin[n][i + 1], skin[n + 1][i + 1], skin[n + 1][i]]
      if (rings[n].r[0] < 1e-3) k.quad(finish, four[3].p, four[0].p, four[2].p, four[2].p, tone, undefined, [four[3].n, way.map((w) => -w) as unknown as Point, four[2].n, four[2].n])
      else k.quad(finish, four[0].p, four[1].p, four[2].p, four[3].p, tone, undefined, four.map((each) => each.n))
    }
  }
  for (const [n, sign] of [[0, -1], [last, 1]] as const) if (rings[n].r[0] > 0.012) for (let i = 1; i + 1 < sides; i++) {
    const [a, b, c] = [skin[n][0].p, skin[n][i].p, skin[n][i + 1].p]
    if (sign > 0) k.tri(finish, a, b, c, typeof colour === 'string' ? colour : colour(Math.max(0, n - 1)))
    else k.tri(finish, a, c, b, typeof colour === 'string' ? colour : colour(0))
  }
}

/** A round limb from one point to another. */
export const limb = (k: Faces, finish: string, a: Point, b: Point, r0: number, r1: number, colour: string, sides = 6) =>
  tube(k, finish, [{ at: a, r: [r0, r0] }, { at: b, r: [r1, r1] }], colour, sides, Math.abs(b[0] - a[0]) > Math.hypot(b[1] - a[1], b[2] - a[2]) ? [0, 1, 0] : [1, 0, 0])

/** Finishes that read no pattern from `metres`. */
const SMOOTH = new Set(['plain', 'cloths', 'gilt', 'lampGlass'])
/** The same shape with every corner kept once, which takes a third to a half of the memory. */
export function welded({ attributes }: Shape, finish: string): Shape {
  const names = Object.keys(attributes).filter((name) => name !== 'metres' || !SMOOTH.has(finish))
  const kept = new Map<string, number>()
  const from: number[] = []
  const index = Array.from({ length: attributes.position.array.length / 3 }, (_, i) => {
    const key = names.map((name) => {
      const { array, size } = attributes[name]
      return Array.from({ length: size }, (_, n) => Math.round(array[i * size + n] * 2000)).join()
    }).join()
    let at = kept.get(key)
    if (at === undefined) {
      kept.set(key, at = from.length)
      from.push(i)
    }
    return at
  })
  return shapeOf(Object.fromEntries(names.map((name) => {
    const { array, size } = attributes[name]
    return [name, { array: Float32Array.from({ length: from.length * size }, (_, n) => array[from[Math.floor(n / size)] * size + n % size]), size }]
  })), index)
}

/** Draws with a kit of its own, and hands on what that made with its corners shared. */
export function apart({ k, to, random }: Work, group: string, draw: (k: Kit) => void, { casts = true, spare = false } = {}) {
  const own = new Kit(random)
  own.fine = k.fine
  own.group = group
  draw(own)
  for (const { group: name, finish, shape } of own.raise()) to.add(welded(shape, finish), { name: `${name} ${finish}`, frame: 'building', finish, casts: casts && finish !== 'window' && finish !== 'railing', receives: true, ...(spare && { spare: 'detail' as const }) })
}
