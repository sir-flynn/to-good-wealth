import type { Sculptor } from '../../sculpt/Sculptor'

const STEPS = 180
const HALF = 1.39
/** Steps to each side within which the lowest ground counts, so that a post or a tree is passed over. */
const PAST_POSTS = 3
const SOFTLY = 3

const around = (heights: number[], i: number, reach: number) => Array.from({ length: 2 * reach + 1 }, (_, k) => heights[(i + k - reach + STEPS) % STEPS])

/** Finds how high a sculpted model's own ground stands where it is cut, for each turn round it. What rises above `most` there is a wall or a cliff, which the land does not climb. */
export function groundEdge({ soFar: { points, corners } }: Pick<Sculptor, 'soFar'>, most: number): (turn: number) => number {
  const spots = Array.from({ length: STEPS }, (_, i) => {
    const turn = (i / STEPS) * Math.PI * 2
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
    const out = HALF / Math.max(Math.abs(dx), Math.abs(dz))
    return { x: dx * out, z: dz * out }
  })
  const at = Float32Array.from(points) // rounded as the finished model will be, since some ground ends on the very line that is looked along
  const within = (corner: number) => Math.abs(at[corner * 3]) < HALF && Math.abs(at[corner * 3 + 2]) < HALF
  const tops = new Array<number>(STEPS).fill(0)
  for (let t = 0; t < corners.length; t += 3) {
    if (within(corners[t]) && within(corners[t + 1]) && within(corners[t + 2])) continue // as nearly all of them are
    const [a, b, c] = [corners[t] * 3, corners[t + 1] * 3, corners[t + 2] * 3]
    const [ax, az, bx, bz, cx, cz] = [at[a], at[a + 2], at[b], at[b + 2], at[c], at[c + 2]]
    const [x0, x1, z0, z1] = [Math.min(ax, bx, cx), Math.max(ax, bx, cx), Math.min(az, bz, cz), Math.max(az, bz, cz)]
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(area) < 1e-9) continue // a wall
    for (let i = 0; i < STEPS; i++) {
      const { x, z } = spots[i]
      if (x < x0 || x > x1 || z < z0 || z > z1) continue
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area
      const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area
      if (u >= 0 && v >= 0 && u + v <= 1) tops[i] = Math.max(tops[i], at[a + 1] + u * (at[b + 1] - at[a + 1]) + v * (at[c + 1] - at[a + 1]))
    }
  }
  const lowest = tops.map((_, i) => Math.min(most, ...around(tops, i, PAST_POSTS)))
  const soft = lowest.map((_, i) => around(lowest, i, SOFTLY).reduce((sum, height) => sum + height, 0) / (2 * SOFTLY + 1))
  return (turn) => {
    const on = (((turn / (Math.PI * 2)) % 1) + 1) % 1 * STEPS
    const i = Math.floor(on) % STEPS
    return soft[i] + (soft[(i + 1) % STEPS] - soft[i]) * (on - Math.floor(on))
  }
}
