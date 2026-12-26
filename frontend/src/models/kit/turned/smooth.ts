import { LatheGeometry, Matrix4, Vector2, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

/** A shape turned on a lathe: [radius, height] pairs from the bottom up. */
export function turned(s: Sculptor, profile: readonly (readonly [radius: number, y: number])[], at: Vector3, sides: number, finish: Finish): void {
  s.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides), finish, new Matrix4().setPosition(at))
}

/** A classical column with a moulded foot and head. `at` is the centre of its base. */
export function column(s: Sculptor, at: Vector3, height: number, radius: number, finish: Finish, high: boolean): void {
  const r = radius
  const shaft: [number, number][] = [[r * 0.98, r * 0.5], [r, height * 0.35], [r * 0.82, height - r * 1.5]]
  const foot: [number, number][] = [[r * 1.45, 0], [r * 1.45, r * 0.35], [r * 1.15, r * 0.5]]
  const head: [number, number][] = [[r * 0.82, height - r * 1.5], [r * 1.25, height - r * 0.7], [r * 1.4, height - r * 0.6], [r * 1.4, height]]
  turned(s, high ? [...foot, ...shaft, ...head.slice(1)] : [[r * 1.3, 0], [r, r * 0.5], [r * 0.82, height - r], [r * 1.35, height]], at, high ? 10 : 6, finish)
}
