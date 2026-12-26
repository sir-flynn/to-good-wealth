import { Matrix4, Vector3 } from 'three'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

/** A flat rectangle facing +z in the given frame, for details too thin to need sides. */
export function panel(s: Sculptor, x: Span, y: Span, z: number, finish: Finish, matrix = new Matrix4()): void {
  const normal = new Vector3(0, 0, 1).transformDirection(matrix)
  const corner = (px: number, py: number) => s.vertex(new Vector3(px, py, z).applyMatrix4(matrix), normal, finish)
  s.quad(corner(x[0], y[0]), corner(x[1], y[0]), corner(x[1], y[1]), corner(x[0], y[1]))
}
