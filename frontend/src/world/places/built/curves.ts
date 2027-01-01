import type { Spot } from '../kit/building/Faces'

// Grounds are drawn from simple curves and boxes. Long lists of points are how maps are written, and npm run world:guard refuses them.

const RAD = Math.PI / 180

/** Part of an oval round a middle, from one angle to another in degrees: 0 is towards v, 90 towards u. */
export const oval = ([u, v]: Spot, wide: number, deep: number, from = 0, to = 360, steps = 24): Spot[] => Array.from({ length: steps + 1 }, (_, i): Spot => {
  const a = (from + (to - from) * i / steps) * RAD
  return [u + Math.sin(a) * wide, v + Math.cos(a) * deep]
})

/** The corners of a box. */
export const rect = (u0: number, v0: number, u1: number, v1: number): Spot[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]

/** As u, v, u, v, for what is written that way. */
export const flat = (line: readonly Spot[]): number[] => line.flatMap(([u, v]) => [u, v])
