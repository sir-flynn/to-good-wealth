import { smooth } from '../../kit/noise'
import { BED, LAKE, OURS, shore } from './measures'

// The lie of the land. All is counted in the place's own axes: v is towards the lake, and what is inland has a v under nought.

/** How steep the slope is down to the lake, how wide the beach, and how high it ends over the water. */
const [STEEP, BEACH, TOP] = [0.27, 7.4, 0.8]
/** The bench that is cut for the cabin. */
const [WIDE, FROM, TO] = [9.5, -6.4, 6.9]

/** Height over the bench of the land about the cabin. */
export function lie(u: number, v: number): number {
  const inland = shore(u) - v
  if (inland < BEACH) return LAKE + (inland > 0 ? inland * TOP / BEACH : inland * 0.17)
  const wild = (0.5 * Math.sin(u * 0.16 + v * 0.07) + 0.35 * Math.sin(u * 0.05 - v * 0.19 + 2)) * smooth(BEACH, BEACH + 9, inland)
  const slope = LAKE + TOP + (inland - BEACH) * STEEP + wild
  const apart = Math.hypot(Math.max(0, Math.abs(u) - WIDE), Math.max(0, FROM - v, v - TO))
  return slope * smooth(0, 7.5, apart)
}

/** How far a spot lies within the floor of needles and grass that we lay ourselves: 1 in the middle, 0 at its edge. */
export const laid = (u: number, v: number) => smooth(44, 38, Math.abs(u)) * smooth(-37, -31, v) * smooth(21, 19, v)
/** The map's ground lies under that floor, far enough that its wide steps never come through. What stands there stands on `floorAt`. */
const UNDER = 0.5
/** And this much under the beach. */
export const BELOW = 0.3
export const floorAt = (u: number, v: number, ground: number) => ground + (lie(u, v) - ground) * laid(u, v)

/** The ground as we want it: ours near the cabin, the map's farther off, and a bed under all the water. */
export function shaped(u: number, v: number, given: number): number {
  const ours = smooth(OURS, OURS - 16, Math.abs(u)) * smooth(-56, -38, v) * smooth(75, 55, v)
  const inland = shore(u) - v
  const beach = smooth(150, 130, Math.abs(u)) * smooth(7.6, 6.6, inland) * smooth(-4, -2, inland)
  const y = (ours ? given + (lie(u, v) - given) * ours : given) - UNDER * laid(u, v) - BELOW * beach
  if (y > LAKE + 0.02) return y
  return Math.max(LAKE - BED - Math.max(0, Math.hypot(u, v) - 300) / 400, ours > 0.99 ? y : -Infinity)
}

/** Which way a compass bearing lies in the place's own axes. */
export const towards = (bearing: number, far: number): [u: number, v: number] => {
  const a = (bearing - 262) * Math.PI / 180
  return [-Math.sin(a) * far, Math.cos(a) * far]
}
