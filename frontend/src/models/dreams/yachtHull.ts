import { Vector3 } from 'three'
import type { Finish } from '../sculpt/finish'
import type { PlanPoint } from '../sculpt/prism'
import type { Sculptor } from '../sculpt/Sculptor'

// All yacht dimensions are in metres on a 112 m hull: x runs from the stern (0) to the bow, y up from the waterline.
export const LENGTH = 112
/** The length of Aqualot at sea, in the units of the scene before the board scales her. */
export const HULL = 11.6
const HALF_BEAM = 7.8
const RAKE = 9

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Half width at a point along the hull: full through the middle, a long fine entry at the bow. */
export function halfBeam(x: number): number {
  const t = x / LENGTH
  const entry = Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 2.1) ** 0.95
  return HALF_BEAM * (0.86 + 0.14 * smooth(0, 0.3, t)) * entry
}

/** Height of the hull side: low at the bathing platform, one long curve up, then level to the bow. */
export function sheer(x: number): number {
  return 1.6 + 5.2 * smooth(5, 26, x) + 3.4 * smooth(22, 62, x) + 1.0 * smooth(60, LENGTH, x)
}

/** The bow leans back as it rises, so the waterline is the longest line of the yacht. */
export function raked(x: number, y: number): number {
  return x - RAKE * Math.max(0, y / 10) * smooth(0.55, 1, x / LENGTH) ** 2
}

export function yachtHull(s: Sculptor, stations: number, rows: number, finish: Finish): void {
  const at = (i: number, j: number, side: number) => {
    const x = (LENGTH * i) / stations
    const y = -1.2 + (sheer(x) + 1.2) * (j / rows)
    const flare = 0.86 + 0.14 * smooth(-1.2, 6, y)
    return new Vector3(raked(x, y), y, side * halfBeam(x) * flare)
  }
  for (const side of [-1, 1]) {
    const grid: number[][] = []
    for (let i = 0; i <= stations; i++) {
      grid.push([])
      for (let j = 0; j <= rows; j++) {
        const here = at(i, j, side)
        const along = at(Math.min(stations, i + 0.5), j, side).sub(at(Math.max(0, i - 0.5), j, side))
        const up = at(i, Math.min(rows, j + 0.5), side).sub(at(i, Math.max(0, j - 0.5), side))
        const normal = new Vector3().crossVectors(along, up).multiplyScalar(side).normalize()
        grid[i].push(s.vertex(here, normal, finish))
      }
    }
    for (let i = 0; i < stations; i++) {
      for (let j = 0; j < rows; j++) {
        const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
        if (side > 0) s.quad(a, b, c, d)
        else s.quad(d, c, b, a)
      }
    }
  }
}

/** A deck outline that follows the hull, with a rounded stern end and a tapering or rounded fore end. */
export function deckPlan(aft: number, fore: number, maxHalfWidth: number, inset: number, points: number, roundness = 7, y = 0): PlanPoint[] {
  const starboard: PlanPoint[] = []
  for (let i = 0; i <= points; i++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / points)
    const x = aft + (fore - aft) * t
    const stern = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (x - aft) / roundness) ** 2))
    const nose = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (fore - x) / 3) ** 2))
    starboard.push([raked(x, y), Math.max(0.02, Math.min(halfBeam(x) - inset, maxHalfWidth) * stern * nose)])
  }
  return [...starboard, ...starboard.map(([x, z]): PlanPoint => [x, -z]).reverse()]
}
