import { Color, ShapeUtils, Vector2 } from 'three'
import type { Point, Spot } from '../kit/building/Faces'
import { ballRound, type Shape, values } from '../kit/shape'

/** What a wall's windows need to know: how wide a bay is and how high a storey, how many storeys have windows, and a number of its own. */
export type Cell = readonly [bay: number, storey: number, storeys: number, own: number]
const BLIND: Cell = [0, 1, 0, 0]

const colours = new Map<string, readonly [number, number, number]>()
const rgb = (hex: string) => {
  let found = colours.get(hex)
  if (!found) colours.set(hex, found = new Color(hex).toArray() as [number, number, number])
  return found
}

/** The triangles of a flat outline with holes in it, seen from above. */
export function filled(outline: readonly Spot[], holes: readonly (readonly Spot[])[]): [Spot, Spot, Spot][] {
  const flat = (pts: readonly Spot[]) => pts.map(([x, z]) => new Vector2(x, z))
  const all = [outline, ...holes].flat()
  return ShapeUtils.triangulateShape(flat(outline), holes.map(flat)).map((face) => {
    const [a, b, c] = face.map((i) => all[i])
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, c, b] : [a, b, c]
  })
}

/** Thousands of plain faces of one finish, whose corners are shared, so that a whole town is small. */
export class Mass {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly metres: number[] = []
  private readonly color: number[] = []
  private readonly cell: number[] = []
  private readonly index: number[] = []

  constructor(private readonly windows = false) {}

  get triangles() { return this.index.length / 3 }

  private corner([x, y, z]: Point, normal: Point, s: number, t: number, colour: string, cell: Cell) {
    this.position.push(x, y, z)
    this.normal.push(...normal)
    this.metres.push(s, t)
    this.color.push(...rgb(colour))
    if (this.windows) this.cell.push(...cell)
    return this.position.length / 3 - 1
  }

  /** An upright wall from a to b, seen from the right of that way. `foot` is where its lowest storey begins. */
  wall([ax, az]: Spot, [bx, bz]: Spot, low: number, foot: number, top: number, colour: string, cell: Cell = BLIND) {
    const long = Math.hypot(bx - ax, bz - az)
    if (long < 0.05 || top <= low) return
    const out: Point = [(bz - az) / long, 0, -(bx - ax) / long]
    const [p, q, r, s] = [[bx, low, bz, 0], [ax, low, az, long], [ax, top, az, long], [bx, top, bz, 0]].map(([x, y, z, along]) => this.corner([x, y, z], out, along, y - foot, colour, cell))
    this.index.push(p, q, r, p, r, s)
  }

  /** Three or four corners, anticlockwise from outside. */
  face(corners: readonly Point[], colour: string) {
    const [a, b, c] = [corners[0], corners[1], corners[corners.length - 1]]
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const size = Math.hypot(...n)
    if (size < 1e-6) return
    const normal: Point = [n[0] / size, n[1] / size, n[2] / size]
    const wide = Math.hypot(...u)
    const [s, t] = [u.map((value) => value / wide), [0, 0, 0]]
    t[0] = normal[1] * s[2] - normal[2] * s[1]
    t[1] = normal[2] * s[0] - normal[0] * s[2]
    t[2] = normal[0] * s[1] - normal[1] * s[0]
    const at = corners.map((corner) => {
      const d = [corner[0] - a[0], corner[1] - a[1], corner[2] - a[2]]
      return this.corner(corner, normal, d[0] * s[0] + d[1] * s[1] + d[2] * s[2], d[0] * t[0] + d[1] * t[1] + d[2] * t[2], colour, BLIND)
    })
    for (let i = 2; i < at.length; i++) this.index.push(at[0], at[i - 1], at[i])
  }

  /** A flat roof, with its courtyards left open. */
  cap(outline: readonly Spot[], y: number, colour: string, yards: readonly (readonly Spot[])[] = []) {
    const from = new Map([outline, ...yards].flat().map((spot) => [spot, this.corner([spot[0], y, spot[1]], [0, 1, 0], ...spot, colour, BLIND)]))
    for (const corners of filled(outline, yards)) this.index.push(...corners.map((spot) => from.get(spot)!))
  }

  shape(): Shape | null {
    if (!this.index.length) return null
    return {
      attributes: {
        position: values(this.position, 3), normal: values(this.normal, 3), metres: values(this.metres, 2), color: values(this.color, 3), ...(this.windows && { cell: values(this.cell, 4) }),
      },
      index: Uint32Array.from(this.index), ball: ballRound(this.position),
    }
  }
}
