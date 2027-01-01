import type { Insets } from '../camera/framing'

/** The middle of the upper edge of a name, in pixels, and how large it is. */
export interface Name { x: number; y: number; wide: number; high: number }

const AIR = 4
const EDGE = 8
/** How far a name may go from where it belongs to make room for another, nearest first. */
const SHIFTS = [0, 12, -12, 24, -24, 40]

/** Where each name of the bay stands, the first ones first. One that would lie on another, or under the table, is left out: what it names can still be pressed. */
export function placeNames(names: Name[], width: number, height: number, { top, right, bottom, left }: Insets): ({ x: number; y: number } | null)[] {
  const taken: { x: number; y: number; wide: number; high: number }[] = []
  return names.map(({ x, y, wide, high }) => {
    const half = wide / 2
    const [from, to] = [left + EDGE + half, width - right - EDGE - half]
    if (from > to || x < left || x > width - right) return null
    const middle = Math.min(to, Math.max(from, x))
    for (const shift of SHIFTS) {
      const at = y + shift
      if (at < top + AIR || at + high > height - bottom - AIR) continue
      if (taken.some((other) => Math.abs(other.x - middle) < (other.wide + wide) / 2 + AIR && at < other.y + other.high + AIR && other.y < at + high + AIR)) continue
      taken.push({ x: middle, y: at, wide, high })
      return { x: middle, y: at }
    }
    return null
  })
}
