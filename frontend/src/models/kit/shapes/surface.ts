import { MathUtils, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

/** A point on a curved sheet, for u and v from 0 to 1. */
export type Sheet = (u: number, v: number) => Vector3

export interface SurfaceOptions {
  /** Turn the lit side over. Unflipped, it faces along (step in u) x (step in v). */
  flip?: boolean
  glow?: (u: number, v: number) => number
}

const STEP = 0.012

function normalAt(sheet: Sheet, u: number, v: number): Vector3 {
  // stay just inside the sheet, where even a pole or a pointed corner has a slope
  const a = MathUtils.clamp(u, STEP, 1 - STEP)
  const b = MathUtils.clamp(v, STEP, 1 - STEP)
  const along = sheet(a + STEP, b).sub(sheet(a - STEP, b))
  const up = sheet(a, b + STEP).sub(sheet(a, b - STEP))
  return along.cross(up).normalize()
}

/** Covers a curved sheet with a smooth grid of nu by nv panels. */
export function surface(
  s: Sculptor, nu: number, nv: number, sheet: Sheet, finish: Finish | ((u: number, v: number, at: Vector3) => Finish), options: SurfaceOptions = {},
): void {
  const { flip = false, glow } = options
  const rows: number[][] = []
  for (let i = 0; i <= nu; i++) {
    const u = i / nu
    rows.push([])
    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      const at = sheet(u, v)
      const normal = normalAt(sheet, u, v)
      if (flip) normal.negate()
      rows[i].push(s.vertex(at, normal, typeof finish === 'function' ? finish(u, v, at) : finish, glow?.(u, v)))
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]
      if (flip) s.quad(d, c, b, a)
      else s.quad(a, b, c, d)
    }
  }
}

/** The way a finish changes part of the way towards another. */
export function blend(from: Finish, to: Finish, amount: number): Finish {
  const t = MathUtils.clamp(amount, 0, 1)
  return {
    ...from,
    colour: from.colour.clone().lerp(to.colour, t),
    roughness: MathUtils.lerp(from.roughness, to.roughness, t),
    glow: MathUtils.lerp(from.glow, to.glow, t),
  }
}
