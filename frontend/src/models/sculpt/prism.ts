import { ShapeUtils, Vector2, Vector3 } from 'three'
import type { Finish } from './finish'
import type { Sculptor } from './Sculptor'

export type PlanPoint = readonly [x: number, z: number]

const SMOOTH_ABOVE = Math.cos(Math.PI / 5)
const UP = new Vector3(0, 1, 0)
const DOWN = new Vector3(0, -1, 0)

/** Extrudes a plan outline upwards. Gentle bends in the outline shade smoothly, corners stay crisp. */
export function prism(s: Sculptor, outline: readonly PlanPoint[], y0: number, y1: number, finish: Finish, sides: Finish = finish): void {
  const flat = outline.map(([x, z]) => new Vector2(x, z))
  const points = ShapeUtils.area(flat) < 0 ? flat.reverse() : flat
  const count = points.length

  const cap = (y: number, normal: Vector3) => points.map((p) => s.vertex(new Vector3(p.x, y, p.y), normal, finish))
  const top = cap(y1, UP)
  const bottom = cap(y0, DOWN)
  for (const [a, b, c] of ShapeUtils.triangulateShape(points, [])) {
    s.triangle(top[c], top[b], top[a])
    s.triangle(bottom[a], bottom[b], bottom[c])
  }

  const faces = points.map((p, i) => {
    const next = points[(i + 1) % count]
    return new Vector3(next.y - p.y, 0, p.x - next.x).normalize()
  })
  const blend = (here: Vector3, neighbour: Vector3) =>
    here.dot(neighbour) > SMOOTH_ABOVE ? here.clone().add(neighbour).normalize() : here
  points.forEach((p, i) => {
    const next = points[(i + 1) % count]
    const start = blend(faces[i], faces[(i + count - 1) % count])
    const end = blend(faces[i], faces[(i + 1) % count])
    const a = s.vertex(new Vector3(p.x, y0, p.y), start, sides)
    const b = s.vertex(new Vector3(next.x, y0, next.y), end, sides)
    const c = s.vertex(new Vector3(next.x, y1, next.y), end, sides)
    const d = s.vertex(new Vector3(p.x, y1, p.y), start, sides)
    s.quad(d, c, b, a)
  })
}
