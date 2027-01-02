import { Color, ShapeUtils, Vector2 } from 'three'
import type { Random } from '../random'
import { shapeOf, type Shape, values } from '../shape'

/** A point on the plan: u along the front, v towards the garden. */
export type Spot = readonly [u: number, v: number]
/** A point in the building's own axes, in metres. */
export type Point = readonly [u: number, y: number, v: number]

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (a: Point) => Math.hypot(...a)
function unit(a: Point): Point {
  const l = length(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

const colours = new Map<string, readonly [number, number, number]>()
function rgb(hex: string) {
  let found = colours.get(hex)
  if (!found) {
    const { r, g, b } = new Color(hex)
    colours.set(hex, found = [r, g, b])
  }
  return found
}

/** All the faces of one finish, corner by corner. `metres` says where each lies on its surface, for the pattern of the stone. */
class Bag {
  position: number[] = []
  normal: number[] = []
  metres: number[] = []
  color: number[] = []
  uv: number[] = []
  /** For windows: width, height, and panes across and up. */
  pane: number[] = []
  /** For windows: what sets it apart from the others, its floor, and its kind. */
  kind: number[] = []
}

export interface Raised { group: string; finish: string; shape: Shape }

/** Plain faces, boxes and turned things, gathered by group and finish. */
export class Faces {
  /** Whatever is made next belongs to this. */
  group = 'stone'
  private readonly bags = new Map<string, Bag>()

  constructor(protected readonly random: Random) {}

  protected bag(finish: string): Bag {
    const key = `${this.group}|${finish}`
    let bag = this.bags.get(key)
    if (!bag) this.bags.set(key, bag = new Bag())
    return bag
  }

  /** Four corners anticlockwise from outside, bottom left first; `metres` gives their places on the surface, and `round` the way each faces where the surface is curved. */
  quad(finish: string, a: Point, b: Point, c: Point, d: Point, colour: string, metres?: readonly Spot[], round?: readonly Point[]) {
    const bag = this.bag(finish)
    const n = unit(cross(sub(b, a), sub(d, a)))
    if (!Number.isFinite(n[0]) || n.every((value) => value === 0)) return
    const w = length(sub(b, a))
    const h = length(sub(d, a))
    const flat = Math.abs(n[1]) > 0.95
    const m = metres ?? (flat ? [a, b, c, d].map(([u, , v]) => [u, v] as const) : [[0, a[1]], [w, b[1]], [w, b[1] + h], [0, a[1] + h]] as const)
    const corners = [a, b, c, d]
    for (const i of [0, 1, 2, 0, 2, 3]) {
      bag.position.push(...corners[i])
      bag.normal.push(...(round ? round[i] : n))
      bag.metres.push(...m[i])
      bag.color.push(...rgb(colour))
    }
  }

  tri(finish: string, a: Point, b: Point, c: Point, colour: string) {
    const bag = this.bag(finish)
    const n = unit(cross(sub(b, a), sub(c, a)))
    for (const corner of [a, b, c]) {
      bag.position.push(...corner)
      bag.normal.push(...n)
      bag.metres.push(corner[0] + corner[2], corner[1])
      bag.color.push(...rgb(colour))
    }
  }

  /** A box between two corners. `skip` leaves faces out: 'b' under, 't' on top. */
  box(finish: string, [x0, y0, z0]: Point, [x1, y1, z1]: Point, colour: string, skip = 'b') {
    const side = (a: Point, b: Point, c: Point, d: Point) => this.quad(finish, a, b, c, d, colour)
    side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    if (!skip.includes('t')) side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    if (!skip.includes('b')) side([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  /** A round post or urn: radius and height at each step, turned about a spot. */
  lathe(finish: string, u: number, v: number, profile: readonly (readonly [radius: number, y: number])[], colour: string, sides = 8) {
    const NONE = 1e-4
    const at = (r: number, y: number, t: number): Point => [u + r * Math.sin(t), y, v + r * Math.cos(t)]
    for (let i = 0; i < sides; i++) {
      const a = i / sides * Math.PI * 2
      const b = (i + 1) / sides * Math.PI * 2
      for (let k = 1; k < profile.length; k++) {
        const [r0, y0] = profile[k - 1]
        const [r1, y1] = profile[k]
        if (r1 < NONE) this.tri(finish, at(r0, y0, a), at(r0, y0, b), at(0, y1, 0), colour)
        else if (r0 < NONE) this.tri(finish, at(0, y0, 0), at(r1, y1, b), at(r1, y1, a), colour)
        else this.quad(finish, at(r0, y0, a), at(r0, y0, b), at(r1, y1, b), at(r1, y1, a), colour, [[a * r0, y0], [b * r0, y0], [b * r1, y1], [a * r1, y1]])
      }
    }
  }

  /** Fills a flat outline at a height. */
  cap(finish: string, outline: readonly Spot[], y: number, colour: string) {
    const bag = this.bag(finish)
    for (const face of ShapeUtils.triangulateShape(outline.map(([u, v]) => new Vector2(u, v)), [])) {
      let [a, b, c] = face.map((i) => outline[i])
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b]
      for (const [u, v] of [a, b, c]) {
        bag.position.push(u, y, v)
        bag.normal.push(0, 1, 0)
        bag.metres.push(u, v)
        bag.color.push(...rgb(colour))
      }
    }
  }

  /** Everything made so far, one shape for each group and finish. */
  raise(): Raised[] {
    return [...this.bags].filter(([, bag]) => bag.position.length).map(([key, bag]) => {
      const [group, finish] = key.split('|')
      const { position, normal, metres, color, uv, pane, kind } = bag
      return {
        group, finish, shape: shapeOf({
          position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3),
          ...(uv.length && { uv: values(uv, 2), pane: values(pane, 4), kind: values(kind, 3) }),
        }),
      }
    })
  }
}
