import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'

// An invented house, the one on the board at its full size, ten and a half metres to a unit. Nothing here was measured or looked up anywhere.
// u is to the right as one stands at the pool and looks at the house, v is towards whoever looks, and y is up from the sand.

/** Degrees that its axes are turned, for its back to look out over the plain and its front up the slope. */
export const TURN = 60

/** The band: its ends, its straight back edge, and where its front edge is bent. */
export const BAND = { u: [-14.7, 14.7], back: -12.6, left: 3.6, fold: [-1.6, -0.2], right: 2.3 } as const
/** Underside and top of its floor, and underside and top of its roof. */
export const [UNDER, FLOOR, CEILING, ROOF] = [4.2, 4.75, 8.12, 8.7]
/** How thick the walls are that close it at both ends, and how far its glass stands behind its edges. */
export const [CHEEK, LEDGE, BEHIND] = [0.5, 1.9, 0.7]
/** Where its front edge lies for each u. */
export const edge = (u: number) => {
  const [a, b] = BAND.fold
  return u < a ? BAND.left + (b - BAND.left) * (u - BAND.u[0]) / (a - BAND.u[0]) : b + (BAND.right - b) * (u - a) / (BAND.u[1] - a)
}
/** Its outline, clockwise from above, drawn in by so much at the front, the back and the ends. */
export const band = (front = 0, back = front, ends = front): Spot[] => {
  const [l, r, f] = [BAND.u[0] + ends, BAND.u[1] - ends, BAND.fold[0]]
  return [[l, BAND.back + back], [r, BAND.back + back], [r, edge(r) - front], [f, edge(f) - front], [l, edge(l) - front]]
}

/** What stands under the band: the low stone floor, the glass rooms on it, and how high that floor is. */
export const PODIUM = 0.8
export const ROOMS = { u: [-8.2, 10.5], front: -2.5, back: -12 } as const
/** Walls of split stone. The left one goes right through the band. */
export const PIERS = [
  { u: [-10.3, -8.2], v: [-10, -0.7], top: 8.1 }, { u: [1.5, 2.8], v: [-8.4, -1.7], top: UNDER }, { u: [10.5, 12], v: [-11, 0.2], top: UNDER },
] as const
export const POST = { u: -13.3, v: 1.5 } as const
/** The dark box on the roof: its ends, back, front glass, and how far its floor and its roof reach out. */
export const SUITE = { u: [-6.5, 5.3], solid: -2.9, back: -11.8, glass: -3.4, floor: -2, roof: -1, y: [ROOF, 9.15, 11.85, 12.3] } as const

export const POOL = { u: [-8, 11.8], v: [-2.5, 6.9], y: 1 } as const
export const PADS = [[-6.5, 0.7], [-4.82, 0.5], [-3.14, 0.3]] as const
export const PAD = { wide: 1.3, long: 4.4 } as const
/** The stair along the front, from the floor of the band to the edge of the water. */
export const STAIR = { u: [3.8, 8.5], v: [0.75, 2.35], treads: 14 } as const
export const TERRACE = { u: [1, 14.2], v: [7.9, 12.7], y: 0.3 } as const
export const BED = { u: [-14.3, -1.3], v: [8.4, 14.4], y: 0.45 } as const
export const CARPORT = { u: [-27.5, -18.5], v: [-12, -6] } as const

/** The sand as we shape it: level about the house, rising gently behind whoever looks and falling away behind the house. */
export const land = (u: number, v: number) => 0.045 * Math.max(0, v - 17) ** 1.06 - 0.085 * Math.max(0, -16 - v) ** 1.05 + 0.16 * Math.sin(u / 9 + 1) * Math.sin(v / 7) * smooth(17, 30, Math.max(Math.abs(u) - 4, Math.abs(v)))
/** How much of a spot is ours, 1 for all, and 0 where the land is as it was. */
export const ours = (u: number, v: number) => 1 - smooth(0, 38, Math.hypot(Math.max(0, Math.abs(u + 3) - 32), Math.max(0, -30 - v, v - 52)))
/** A height over the sand about the house as a camera wants it: over the ground under it. */
export const over = (u: number, y: number, v: number) => [u, y - land(u, v), v] as const
