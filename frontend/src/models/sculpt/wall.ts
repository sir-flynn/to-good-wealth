import { Matrix4 } from 'three'
import { box } from './box'
import type { BoxOptions, Span } from './box'
import type { Finish } from './finish'
import { bronze, plaster } from './palette'
import type { PlanPoint } from './prism'
import type { Sculptor } from './Sculptor'

/** A straight wall standing between two plan points. */
export function wall(s: Sculptor, from: PlanPoint, to: PlanPoint, y: Span, thickness: number, finish: Finish, options: Omit<BoxOptions, 'matrix'> = {}): void {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const matrix = new Matrix4().makeRotationY(-Math.atan2(dz, dx)).setPosition(from[0], 0, from[1])
  box(s, [0, Math.hypot(dx, dz)], y, [-thickness / 2, thickness / 2], finish, { ...options, matrix })
}

/** Floor to ceiling glazing between two plan points, divided into bays by slim posts. */
export function glazing(solid: Sculptor, glass: Sculptor, from: PlanPoint, to: PlanPoint, y: Span, bays: number, post = 0.012): void {
  wall(glass, from, to, y, 0.004, plaster)
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  for (let i = 0; i <= bays; i++) {
    const at = (offset: number): PlanPoint => {
      const t = i / bays + offset / length
      return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    }
    wall(solid, at(-post / 2), at(post / 2), y, post, bronze)
  }
}
