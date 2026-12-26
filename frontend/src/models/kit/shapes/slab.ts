import { ExtrudeGeometry, Matrix4, Shape, ShapeGeometry, Vector2 } from 'three'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

export type Outline = readonly (readonly [x: number, y: number])[]

/** An upright shape seen from the front, given a thickness along z: gables, arches, wings and ears. */
export function slab(s: Sculptor, outline: Outline, z: Span, finish: Finish, matrix = new Matrix4()): void {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
  const geometry = new ExtrudeGeometry(shape, { depth: z[1] - z[0], bevelEnabled: false })
  s.add(geometry, finish, matrix.clone().multiply(new Matrix4().makeTranslation(0, 0, z[0])))
}

/** Only the front of such a shape, for openings and panels laid just proud of a wall. */
export function pane(s: Sculptor, outline: Outline, z: number, finish: Finish, matrix = new Matrix4()): void {
  const geometry = new ShapeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))))
  s.add(geometry, finish, matrix.clone().multiply(new Matrix4().makeTranslation(0, 0, z)))
}

/** A doorway outline standing on y0. `point` above 1 gives a pointed arch, 1 a round one. */
export function arch(x: number, y0: number, width: number, height: number, steps: number, point = 1): Outline {
  const half = width / 2
  const spring = y0 + height - half * point
  const curve = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (Math.PI * i) / steps
    const rise = point > 1 ? 1 - Math.abs(Math.cos(a)) ** 1.6 : Math.sin(a)
    return [x + half * Math.cos(a), spring + half * point * rise] as const
  })
  return [[x - half, y0], [x + half, y0], ...curve]
}
