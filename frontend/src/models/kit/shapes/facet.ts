import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

/** A flat convex face with a crisp edge all round. */
export function facet(s: Sculptor, points: readonly Vector3[], finish: Finish): void {
  const normal = new Vector3().crossVectors(points[1].clone().sub(points[0]), points[2].clone().sub(points[0]))
  if (normal.lengthSq() < 1e-14) return
  normal.normalize()
  const ids = points.map((p) => s.vertex(p, normal, finish))
  for (let i = 2; i < ids.length; i++) s.triangle(ids[0], ids[i - 1], ids[i])
}
