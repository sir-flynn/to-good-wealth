import { Vector3 } from 'three'
import type { Finish } from './finish'
import type { Sculptor } from './Sculptor'

export type SurfacePoint = (u: number, v: number) => Vector3

const NUDGE = 1e-3

/**
 * A smooth curved surface given by a function of u and v, each running from 0 to 1. It faces the way u cross v points;
 * `flip` turns it over, for the mirrored half of a symmetrical shape.
 */
export function sheet(s: Sculptor, columns: number, rows: number, at: SurfacePoint, finish: Finish, flip = false): void {
  const normal = (u: number, v: number) => {
    // edges may close to a point, so slopes are measured just inside them
    const [iu, iv] = [u, v].map((t) => Math.min(1 - 2 * NUDGE, Math.max(2 * NUDGE, t)))
    const du = at(iu + NUDGE, iv).sub(at(iu - NUDGE, iv))
    const dv = at(iu, iv + NUDGE).sub(at(iu, iv - NUDGE))
    return du.cross(dv).multiplyScalar(flip ? -1 : 1).normalize()
  }
  const grid = Array.from({ length: columns + 1 }, (_, i) =>
    Array.from({ length: rows + 1 }, (_, j) => s.vertex(at(i / columns, j / rows), normal(i / columns, j / rows), finish)))
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
      if (flip) s.quad(d, c, b, a)
      else s.quad(a, b, c, d)
    }
  }
}
