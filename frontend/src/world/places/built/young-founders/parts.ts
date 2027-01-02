import { Color, PlaneGeometry, ShapeUtils, SphereGeometry, Vector2 } from 'three'
import { Faces, type Point, type Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Collector, Placing, Stand } from '../../kit/parts'
import { fromGeometry, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { PAINT } from './measures'

// What the school, the halls and the street are all put together from.

/** A point on a wall's face: to the right as one looks at it, and up. */
export type Flat = readonly [x: number, y: number]

/** A flat outline with holes, standing on a wall about a spot along it, `out` in front of it. Runs anticlockwise as seen from outside; `back` turns its face inwards. */
export function plate(k: Faces, finish: string, W: Wall, s: number, outline: readonly Flat[], out: number, colour: string, { holes = [], back = false }: { holes?: readonly (readonly Flat[])[]; back?: boolean } = {}) {
  const flat = (pts: readonly Flat[]) => pts.map(([x, y]) => new Vector2(x, y))
  const all = [outline, ...holes].flat()
  for (const face of ShapeUtils.triangulateShape(flat(outline), holes.map(flat))) {
    let [a, b, c] = face.map((i) => all[i])
    if (((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) !== back) [b, c] = [c, b]
    k.tri(finish, W.at(s - a[0], a[1], out), W.at(s - b[0], b[1], out), W.at(s - c[0], c[1], out), colour)
  }
}

/** A band that follows a line on a wall's face, between it and another with as many points, standing out from `back` to `front`: a coping, an arch. */
export function band(k: Faces, finish: string, W: Wall, s: number, outer: readonly Flat[], inner: readonly Flat[], back: number, front: number, colour: string, under = colour) {
  const at = ([x, y]: Flat, out: number) => W.at(s - x, y, out)
  for (let i = 0; i + 1 < outer.length; i++) {
    const [a, b, c, d] = [outer[i], outer[i + 1], inner[i + 1], inner[i]]
    k.quad(finish, at(a, front), at(b, front), at(c, front), at(d, front), colour)
    k.quad(finish, at(b, back), at(a, back), at(d, back), at(c, back), colour)
    k.quad(finish, at(a, back), at(b, back), at(b, front), at(a, front), colour)
    k.quad(finish, at(c, back), at(d, back), at(d, front), at(c, front), under)
  }
}

/** A circle on a wall's face, or part of one. Radians, from the right and up. */
export const round = (x: number, y: number, r: number, steps: number, from = 0, to = Math.PI * 2): Flat[] => Array.from({ length: steps + 1 }, (_, i): Flat => {
  const t = from + (to - from) * i / steps
  return [x + Math.cos(t) * r, y + Math.sin(t) * r]
})

/** Windows before rooms that one sees into. All of them are one shape. */
export class Rooms {
  private readonly of = { position: [] as number[], normal: [] as number[], metres: [] as number[], room: [] as number[], pane: [] as number[] }

  /** `sill` is over the floor of the room, and `floor` where that lies; `kind` 1 is the exchange hall. */
  add(W: Wall, s: number, floor: number, { w, h, sill, out, across = 4, half = w / 2 + 1.1, high = 3.7, own, kind = 0 }: { w: number; h: number; sill: number; out: number; across?: number; half?: number; high?: number; own: number; kind?: number }) {
    const { position, normal, metres, room, pane } = this.of
    for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
      position.push(...W.at(s - x * w / 2, floor + sill + y * h, out))
      normal.push(W.facing[0], 0, W.facing[1])
      metres.push(x * w / 2, sill + y * h)
      room.push(half, high, own, kind)
      pane.push(w, h, across, sill)
    }
  }

  put(to: Collector, name: string) {
    const { position, normal, metres, room, pane } = this.of
    if (position.length) to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), room: values(room, 4), pane: values(pane, 4) }), { name, frame: 'building', finish: 'rooms', casts: false, receives: true })
  }
}

/** Finishes that throw no shadow. */
const CLEAR = /^(lit|railing|shop|window|spill)$/
/** Sets a thing of several finishes down many times. Only what is made of `plain` takes the colour of its stand. */
export function setDown(to: Collector, name: string, draw: (k: Faces) => void, stands: readonly Stand[], about: Partial<Placing> = {}, plain: readonly string[] = []) {
  if (!stands.length) return
  const k = new Faces(() => 0.5)
  draw(k)
  for (const { finish, shape } of k.raise()) {
    const some = stands.map((each) => ({ ...each, ...(!plain.includes(finish) && { colour: undefined }) }))
    to.crowd(to.shape(`${name} ${finish}`, () => shape), some, { name: `own ${name} ${finish}`, frame: 'building', finish, casts: !CLEAR.test(finish), receives: true, ...about })
  }
}

/** Where a thing stands on a wall, its front turned the way the wall faces. */
export const onWall = (W: Wall, s: number, y: number, out = 0): Stand => {
  const [u, v] = W.spot(s, out)
  return { at: [u, y, v], turn: Math.atan2(W.facing[0], W.facing[1]) }
}

/** A round or a flat-sided bar from one point to another. */
export function rod(k: Faces, finish: string, a: Point, b: Point, r: number, colour: string, sides = 4, end = r) {
  const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...way) || 1
  const [x, y, z] = way.map((each) => each / long)
  const side = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const p = [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]]
  const size = Math.hypot(...p)
  const [pu, py, pv] = p.map((each) => each / size)
  const q = [y * pv - z * py, z * pu - x * pv, x * py - y * pu]
  const at = (o: Point, t: number, radius: number): Point => [o[0] + (pu * Math.cos(t) + q[0] * Math.sin(t)) * radius, o[1] + (py * Math.cos(t) + q[1] * Math.sin(t)) * radius, o[2] + (pv * Math.cos(t) + q[2] * Math.sin(t)) * radius]
  const out = (t: number): Point => [pu * Math.cos(t) + q[0] * Math.sin(t), py * Math.cos(t) + q[1] * Math.sin(t), pv * Math.cos(t) + q[2] * Math.sin(t)]
  for (let i = 0; i < sides; i++) {
    const [t0, t1] = [i / sides * Math.PI * 2, (i + 1) / sides * Math.PI * 2]
    const round_ = sides > 4 ? [out(t0), out(t1), out(t1), out(t0)] : undefined
    k.quad(finish, at(a, t0, r), at(a, t1, r), at(b, t1, end), at(b, t0, end), colour, undefined, round_)
  }
}

/** A lamp: where it hangs, its colour, how wide its glow is, and how far and how strongly it lights the ground at a height. */
export interface Light { at: Point; colour: string; glow: number; /** Metres its light reaches on the ground; nought for none. */ reach?: number; ground?: number; strength?: number; /** The radius of its glass, where it has one. */ glass?: number }
/** The glass of lamps, the glow round each, and their light on the ground. */
export function lights({ to, whole }: Work, all: readonly Light[], name: string) {
  const glass = all.filter((each) => each.glass)
  to.crowd(to.shape('bulb', () => fromGeometry(new SphereGeometry(1, whole ? 8 : 5, whole ? 5 : 3), ['position', 'normal'])), glass.map(({ at, glass: r, colour }) => ({ at, size: r, colour: new Color(colour) })), { name: `${name} glass`, frame: 'building', finish: 'bulb' })
  to.crowd(to.shape('shine', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), all.map(({ at, colour, glow }) => ({ at, size: glow, colour: new Color(colour).multiplyScalar(0.7) })), { name: `${name} glow`, frame: 'building', finish: 'shine' })
  const [position, across, color]: number[][] = [[], [], []]
  for (const { at: [u, , v], colour, reach = 0, ground = 0, strength = 0.3 } of all) if (reach) for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) {
    position.push(u + a * reach, ground + 0.03, v + b * reach)
    across.push(a, b)
    color.push(...new Color(colour).multiplyScalar(strength).toArray())
  }
  if (position.length) to.add(shapeOf({ position: values(position, 3), across: values(across, 2), color: values(color, 3) }), { name: `${name} light`, frame: 'building', finish: 'spill' })
}

/** A flat piece of ground between two corners. */
export const floor = (k: Faces, finish: string, [u0, v0, u1, v1]: readonly [number, number, number, number], y: number, colour: string, turned = false) =>
  k.quad(finish, [u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], colour, turned ? [[v1, u0], [v1, u1], [v0, u1], [v0, u0]] : [[u0, v1], [u1, v1], [u1, v0], [u0, v0]])

/** A roof of two slopes over a box, with its ridge along u or along v, its undersides and the edges of its slates. */
export function gabled(k: Faces, finish: string, [u0, v0, u1, v1]: readonly [number, number, number, number], eaves: number, ridge: number, along: 'u' | 'v', colour: string, { over = 0.35, ends = 0.1, thick = 0.14 } = {}) {
  const [p0, p1, q0, q1] = along === 'u' ? [u0 - ends, u1 + ends, v0, v1] : [v0 - ends, v1 + ends, u0, u1]
  const at = (p: number, y: number, q: number): Point => (along === 'u' ? [p, y, q] : [q, y, p])
  const middle = (q0 + q1) / 2
  const drop = (ridge - eaves) / ((q1 - q0) / 2) * over
  const face = (corners: Point[], flip: boolean, tone = colour) => {
    const [a, b, c, d] = flip ? [corners[1], corners[0], corners[3], corners[2]] : corners
    k.quad(finish, a, b, c, d, tone)
  }
  for (const side of [1, -1]) {
    const foot = side > 0 ? q1 + over : q0 - over
    const flip = (side < 0) !== (along === 'v')
    face([at(p0, eaves - drop, foot), at(p1, eaves - drop, foot), at(p1, ridge, middle), at(p0, ridge, middle)], flip)
    face([at(p1, eaves - drop - thick, foot), at(p0, eaves - drop - thick, foot), at(p0, ridge - thick, middle), at(p1, ridge - thick, middle)], flip, '#6b6257')
    face([at(p0, eaves - drop - thick, foot), at(p1, eaves - drop - thick, foot), at(p1, eaves - drop, foot), at(p0, eaves - drop, foot)], flip)
    for (const [p, turn] of [[p1, false], [p0, true]] as const) face([at(p, eaves - drop - thick, foot), at(p, ridge - thick, middle), at(p, ridge, middle), at(p, eaves - drop, foot)], flip !== turn)
  }
}

/** A chimney with its bands and pots. */
export function chimney(k: Faces, [u, v]: Spot, [wide, deep]: Spot, foot: number, top: number, { finish = 'bond', colour = PAINT.brick as string, pots = 2, along = wide > deep } = {}) {
  const [w, d] = [wide / 2, deep / 2]
  k.box(finish, [u - w, foot, v - d], [u + w, top, v + d], colour, 'b')
  for (const [y, out, high] of [[top - 1.1, 0.07, 0.16], [top - 0.3, 0.14, 0.3]]) k.box('ashlar', [u - w - out, y, v - d - out], [u + w + out, y + high, v + d + out], PAINT.stone, '')
  for (let i = 0; i < pots; i++) {
    const t = ((i + 0.5) / pots - 0.5) * (along ? wide : deep) * 0.95
    k.lathe('painted', u + (along ? t : 0), v + (along ? 0 : t), [[0.19, top], [0.15, top + 0.12], [0.14, top + 0.62], [0.19, top + 0.66], [0.17, top + 0.8], [0.1, top + 0.8], [0.1, top + 0.5]], '#a06a4c', 7)
  }
}

/** A plain opening in a wall: its reveals and its sill, with nothing in it. */
export function reveal(k: Kit, W: Wall, s: number, w: number, y0: number, y1: number, out: number, deep: number, colour: string, finish = 'ashlar') {
  const [a, b, back] = [s - w / 2, s + w / 2, out - deep]
  k.quad(finish, W.at(a, y0, back), W.at(a, y0, out), W.at(a, y1, out), W.at(a, y1, back), colour)
  k.quad(finish, W.at(b, y0, out), W.at(b, y0, back), W.at(b, y1, back), W.at(b, y1, out), colour)
  k.quad(finish, W.at(b, y1, back), W.at(a, y1, back), W.at(a, y1, out), W.at(b, y1, out), colour)
  k.quad(finish, W.at(b, y0, out), W.at(a, y0, out), W.at(a, y0, back), W.at(b, y0, back), colour)
}

/** A wall's face with boxes cut out of it, each from its middle along the wall, its width, and two heights. */
export function pierced(k: Kit, finish: string, W: Wall, y0: number, y1: number, holes: readonly { s: number; w: number; y0: number; y1: number }[], colour: string, out = 0) {
  const levels = [...new Set([y0, y1, ...holes.flatMap((each) => [each.y0, each.y1])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b)
  for (let i = 0; i + 1 < levels.length; i++) {
    const [low, high] = [levels[i], levels[i + 1]]
    let s = 0
    for (const each of holes.filter((hole) => hole.y0 <= low && hole.y1 >= high).sort((a, b) => a.s - b.s)) {
      if (each.s - each.w / 2 > s) k.face(finish, W, s, each.s - each.w / 2, low, high, out, colour)
      s = each.s + each.w / 2
    }
    if (s < W.length) k.face(finish, W, s, W.length, low, high, out, colour)
  }
}

export const around = (ring: readonly Spot[]): Wall[] => ring.map((a, i) => wall(a, ring[(i + 1) % ring.length]))
/** The corners of a box clockwise as seen from above, its south side first. */
export const box = (u0: number, v0: number, u1: number, v1: number): Spot[] => [[u1, v1], [u0, v1], [u0, v0], [u1, v0]]
