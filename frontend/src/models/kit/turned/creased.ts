import { LatheGeometry, Matrix4, Vector2 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

export type ProfilePoint = readonly [radius: number, height: number]

/** Spins a profile, listed from bottom to top, around the vertical axis. Few sides give crisp facets, many shade as a curve. */
export function revolve(s: Sculptor, profile: readonly ProfilePoint[], sides: number, finish: Finish, matrix = new Matrix4()): void {
  const lathe = new LatheGeometry(profile.map(([r, y]) => new Vector2(Math.max(r, 1e-4), y)), sides)
  s.add(toCreasedNormals(lathe, 0.7), finish, matrix)
}
