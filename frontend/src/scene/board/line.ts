// A line on the water measured by the distance along it, and straight work bent to follow it.
import type { BufferGeometry } from 'three'

export type Spot = [x: number, z: number]
/** A point of a line, and the way it runs there. */
interface Point { x: number; z: number; tx: number; tz: number }

export interface Line {
  length: number
  /** Runs straight on past both ends. */
  at: (along: number) => Point
  /** The point so far to the side, which is the left of somebody walking along it. */
  beside: (along: number, across: number) => Spot
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const STEPS = 120

/** A curve that sets off from `a` towards `b` and comes to `d` from `c`. */
export function curve(a: Spot, b: Spot, c: Spot, d: Spot): Spot[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS
    const u = 1 - t
    const on = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]
    return [on(0), on(1)]
  })
}

/** Follows points that lie close enough together to look smooth. */
export function lineThrough(points: Spot[]): Line {
  const along = [0]
  for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const last = points.length - 1
  const length = along[last]
  const ways = points.map((_, i): Spot => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(last, i + 1)]]
    const far = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) / far, (b[1] - a[1]) / far]
  })
  const at = (s: number): Point => {
    if (s <= 0 || s >= length) {
      const i = s <= 0 ? 0 : last
      const over = s <= 0 ? s : s - length
      const [tx, tz] = ways[i]
      return { x: points[i][0] + tx * over, z: points[i][1] + tz * over, tx, tz }
    }
    let [low, high] = [0, last]
    while (high - low > 1) {
      const middle = (low + high) >> 1
      if (along[middle] <= s) low = middle
      else high = middle
    }
    const t = (s - along[low]) / (along[high] - along[low])
    const [tx, tz] = [mix(ways[low][0], ways[high][0], t), mix(ways[low][1], ways[high][1], t)]
    const far = Math.hypot(tx, tz)
    return { x: mix(points[low][0], points[high][0], t), z: mix(points[low][1], points[high][1], t), tx: tx / far, tz: tz / far }
  }
  const beside = (s: number, across: number): Spot => {
    const { x, z, tx, tz } = at(s)
    return [x + tz * across, z - tx * across]
  }
  return { length, at, beside }
}

/** Bends a geometry made with x across, y up and z along so that it follows the line. `spread` widens it there. */
export function bend(geometry: BufferGeometry, line: Line, spread: (along: number) => number): BufferGeometry {
  const { position, normal } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const s = position.getZ(i)
    const { x, z, tx, tz } = line.at(s)
    const across = position.getX(i) * spread(s)
    position.setXYZ(i, x + tz * across, position.getY(i), z - tx * across)
    const [nx, nz] = [normal.getX(i), normal.getZ(i)]
    normal.setXYZ(i, nx * tz + nz * tx, normal.getY(i), nz * tz - nx * tx)
  }
  return geometry
}
