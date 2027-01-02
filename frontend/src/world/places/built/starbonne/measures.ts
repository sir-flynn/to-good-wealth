import { smooth } from '../../kit/noise'

// An invented house, the one on the board at its full size, eleven metres to a unit. Nothing here was measured or looked up anywhere.
// u is to the right as one stands at the pool and looks at the house, v is towards the pool, and y is up from the terrace.

/** A turn that never falls in step with itself, for what stands about by chance. */
export const GOLDEN = Math.PI * (3 - Math.sqrt(5))
/** Degrees that its axes are turned, for the front to look down the slope. */
export const TURN = 30
/** The floors, the underside and the top of the roof. */
export const [GROUND, FIRST, SECOND, CEILING, ROOF] = [0.02, 3.5, 6.9, 10.6, 11.1]
/** How thick a floor is, where the back wall stands, and how far forward the floors and the roof reach. */
export const [SLAB, BACK, EDGE, EAVES] = [0.44, -11.5, -1.9, -1.1]
/** From its left to its right end, and how far forward its glass stands. */
export const STOREYS = [
  { u: [-10.5, 10.1], y: [GROUND, FIRST - SLAB], front: -4.6, bays: 7 }, { u: [-12.3, 11.6], y: [FIRST, SECOND - SLAB], front: -4.4, bays: 8 }, { u: [-12.3, 12.3], y: [SECOND, CEILING], front: -5, bays: 8 },
] as const
/** The great picture frame: a box with neither front nor back. */
export const FRAME = { u: [-6.8, 4.2], y: [3.3, 12.1], v: [-5, 0.7], thick: 0.5 } as const
export const POSTS = [5.7, 9.7, 13.4]
/** The pool, whose water is as high as the terrace, and the basin into which its far edge falls. */
export const POOL = { u: [-10.5, 15.4], v: [1.5, 10.8] } as const
export const BASIN = { y: -2.9, v: [10.8, 12.7] } as const
/** The lawn with the olive, at the left end of the pool, and the bed at its right end. */
export const LAWN = { u: [-15.5, -10.9], v: [1.5, 10.8] } as const
export const BED = { u: [15.9, 19.6], v: [1.5, 10.8] } as const
/** The terraces below, from the basin down: how high, from where to where, and how far the middle of each bows out. */
export const TERRACES = [{ y: -3.1, v: [13.1, 18.5], bow: 0.9 }, { y: -4.6, v: [18.5, 24.6], bow: 1.5 }, { y: -6.2, v: [24.6, 31], bow: 2.2 }] as const
export const SIDES = [-24, 26] as const
/** The steps down the slope. */
export const STEPS = [-19.6, -16.1] as const
/** The wall that holds the hill behind the house, and the court in front of the door on that side. */
export const WALL = { v: -12.9, high: 4.2 } as const
export const COURT = { u: [16.4, 30.4], v: [-14.6, -2.6] } as const

const line = (x: number, points: readonly (readonly [number, number])[]) => {
  const next = points.findIndex(([at]) => at >= x)
  if (next < 0) return points[points.length - 1][1]
  if (!next) return points[0][1]
  const [[a, from], [b, to]] = [points[next - 1], points[next]]
  return from + (to - from) * (x - a) / (b - a)
}

/** From the top of the garden to its foot: the hill, its wall, the shelf of the house, and the slope under the terraces. */
const SLOPE = [[-36, 9.4], [-17, 3.9], [-13.6, -0.35], [1.5, -0.35], [9, -3.7], [13, -3.7], [31, -8.7], [46, -13.4]] as const
/** The ground of the garden as we shape it. What is built stands a little over it. */
export const land = (u: number, v: number) => line(v < -8 ? Math.min(-8, v + 2.6 * smooth(10.5, 13, u)) : v, SLOPE)
/** How much of a spot is ours, 1 for all, and 0 where the land is as it was. */
export const ours = (u: number, v: number) => 1 - smooth(0, 30, Math.hypot(Math.max(0, Math.abs(u - 2) - 33), Math.max(0, -36 - v, v - 46)))
/** A height over the terrace as a camera wants it: over the ground under it. */
export const over = (u: number, y: number, v: number) => [u, y - land(u, v), v] as const
