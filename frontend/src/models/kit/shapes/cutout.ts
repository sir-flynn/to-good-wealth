import { ExtrudeGeometry, Matrix4, Path, Shape, Vector2 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'

export type Outline = readonly (readonly [x: number, y: number])[]

const vectors = (outline: Outline) => outline.map(([x, y]) => new Vector2(x, y))

/** A round-headed opening standing on y = foot, listed from its right foot over the top to its left. */
export function arch(centre: number, foot: number, spring: number, radius: number, steps: number): Outline {
  const head = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const angle = (Math.PI * i) / steps
    return [centre + Math.cos(angle) * radius, spring + Math.sin(angle) * radius]
  })
  return [[centre + radius, foot], ...head, [centre - radius, foot]]
}

/** A slab cut to an upright outline, with openings, centred on z = 0. */
export function cutout(s: Sculptor, outline: Outline, openings: readonly Outline[], thickness: number, finish: Finish, matrix = new Matrix4()): void {
  const shape = new Shape(vectors(outline))
  shape.holes.push(...openings.map((opening) => new Path(vectors(opening))))
  const geometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  s.add(geometry, finish, matrix.clone().multiply(new Matrix4().makeTranslation(0, 0, -thickness / 2)))
}

interface ArcadeOptions {
  bays: number
  pier: number
  spring: number
  thickness: number
  steps: number
  finish: Finish
}

/** A wall of round arches between two plan points. */
export function arcade(s: Sculptor, from: PlanPoint, to: PlanPoint, foot: number, top: number, options: ArcadeOptions): void {
  const { bays, pier, spring, thickness, steps, finish } = options
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const length = Math.hypot(dx, dz)
  const bay = length / bays
  const cuts = Array.from({ length: bays }, (_, i) => arch(length - bay * (i + 0.5), 0, spring - foot, (bay - pier) / 2, steps))
  const outline: Outline = [[0, 0], [0, top - foot], [length, top - foot], [length, 0], ...cuts.flat()]
  cutout(s, outline, [], thickness, finish, new Matrix4().makeRotationY(-Math.atan2(dz, dx)).setPosition(from[0], foot, from[1]))
}
