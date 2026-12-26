import { Matrix4, SphereGeometry, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { turned } from '../turned/crisp'

/** A plain figure with no features, for scale and company: a tapered coat and a head. Seated figures keep only the upper half. */
export function silhouette(s: Sculptor, at: Vector3, height: number, coat: Finish, seated = false): void {
  const foot = seated ? 0.45 : 0
  const h = height
  const matrix = new Matrix4().makeTranslation(at.x, at.y - foot * h, at.z)
  turned(s, [[h * 0.1, h * foot], [h * 0.115, h * 0.5], [h * 0.13, h * 0.74], [h * 0.05, h * 0.84]], 6, coat, { matrix, smooth: true })
  const head = new Matrix4().makeTranslation(0, h * 0.91, 0).premultiply(matrix)
  s.add(new SphereGeometry(h * 0.085, 6, 4), P.sandstone, head)
}
