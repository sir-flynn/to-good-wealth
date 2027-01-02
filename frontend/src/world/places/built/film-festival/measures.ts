import type { Spot } from '../../kit/building/Faces'
import type { Eye } from '../kind'

// The Palais des Festivals at Cannes in metres, from what anybody sees from the square before it. Nought is the middle of the steps near
// their top, on the level of the square. v runs out of the front, towards 62 degrees from north, and u along it to the right, towards 332.

/** Degrees anticlockwise that bring v from south round to 62. */
export const TURN = 118
/** The glass front, the head of the steps, and the wall with the doors. */
export const [FRONT, HEAD, DOORS] = [-6, -1.6, -7.6]
export const STEPS = { count: 24, rise: 0.16, tread: 0.36, top: 6, foot: 7 } as const
/** One step deep more after the eighth and the sixteenth. */
export const REST = [8, 16]
export const LANDING = STEPS.count * STEPS.rise
export const FOOT = HEAD + (STEPS.count - 1 + REST.length) * STEPS.tread
/** The white box over them: how far it reaches to either side and out, and its heights. It falls to the right. */
export const BOX = { half: 13.5, front: 1, back: -34, under: 8.5, inner: 7.9, left: 19, right: 17 } as const
/** From left to right along the front: the glass, the steps, the low hall. */
export const [LEFT, MOUTH, RIGHT] = [-38, 11, 32]
export const GLASS_TOP = 15
/** The picture on the box. */
export const SCREEN = { half: 7.5, low: 9.35, high: 16.85 } as const

/** The corners of the main block behind, clockwise from above, beginning where the front meets the prow. */
export const PROW = { base: [32, FRONT], far: [45, -11.3], tip: [[47.6, 10.4], [45.2, 11.4]] } as const
export const BLOCK: Spot[] = [[RIGHT, FRONT], [LEFT, FRONT], [LEFT, -74], [-16, -108], [44, -104], [72, -66], [67.6, -39.2], [45, -11.3]]
/** The second block, across a service road, which stands out into the sea. */
export const SECOND = { u0: -155, u1: -50, v0: -146, v1: -16, top: 14 } as const

/** Half the width of the carpet so far from the foot of the steps. */
export const CARPET = { foot: 7, half: 4.5, narrow: 9, straight: 35, end: 22, bend: 25 * Math.PI / 180, high: 0.07 } as const
/** The press stands on both sides, in three tiers. */
export const PRESS = { from: 11.5, to: 41, near: 6.7, deep: 1.1, tier: 0.35, tiers: 3 } as const

const [C, S] = [0.682, 0.731]
/** A spot by how far it lies along the road, towards 105 degrees, and how far over it, towards 15, from the foot of the steps. */
export const road = (s: number, t: number): Spot => [-C * s + S * t, 7 + S * s + C * t]
/** The way of the road as an angle for what faces v when it is not turned. */
export const ROAD_TURN = Math.atan2(-C, S)
/** From the square outwards: kerb, kerb of the strip, its other kerb, the far kerb, the houses. */
export const LANES = { near: 44, strip: [53, 58], far: 67, houses: 78 } as const

/** As the maps have it: the square lies high over the water. */
export const SEA = -12
/** The quays of the old harbour. */
export const QUAY = SEA + 1.8
/** The beach: from the wall of the promenade, `high` over its sand, by dry sand as far as `dry` to the water at `wet`, and how far it runs along the road before it is the land's own again. */
export const BEACH = { top: -44, high: 4.4, dry: -80, wet: -110, deep: -136, end: 205 } as const
/** How high its sand lies so far over from the steps. It is nearly level where people lie, and steeper where the waves reach. */
export const sandAt = (t: number, s = 0) => {
  const { top, high, dry, wet, deep } = BEACH
  const bank = SEA + 4
  if (t > dry) return -high + (bank + high) * (top - t) / (top - dry)
  const cusps = (Math.sin(s / 7.5) + 0.7 * Math.sin(s / 17 + 1)) * 0.16
  if (t > wet) return bank - 4 * (dry - t) / (dry - wet) + cusps * (dry - t) / (dry - wet)
  return SEA + cusps - 3 * Math.min(1, (wet - t) / (wet - deep))
}
/** The old harbour is a box of water: a corner by the Palais, how far its quay runs away from there, and how far its boats lie out. */
export const HARBOUR = { corner: [168, -111], long: 240, wide: 170 } as const
/** A spot in it, so far along its quay and so far out from it. */
export const harbour = (along: number, out: number): Spot => [HARBOUR.corner[0] + 0.492 * along - 0.87 * out, HARBOUR.corner[1] - 0.87 * along - 0.492 * out]
/** The ends of the quay behind the Palais, which runs on from that corner. */
export const QUAYS: Spot[] = [[62, -122], [-30, -176]]
/** Where its stones end under the Palais, from the far end of that quay back to its corner. */
export const UNDER: Spot[] = [[-52, -160], [-40, -112], [-16, -108], [44, -104], [72, -66], [110, -60]]
export const [WHITE, SHADE, STEEL, DARK, RED] = ['#e9e6de', '#c9c6be', '#8f9498', '#16181b', '#5c070e']

/** Half the width of the carpet so far from the steps, where it leaves them as wide as they are. */
export const halfOf = (d: number) => CARPET.half + (CARPET.foot - CARPET.half) * Math.max(0, 1 - d / CARPET.narrow) ** 1.5

/** A film lamp: where its stand is, how high it hangs, and what it shines on. */
export interface FilmLamp { at: Spot; high: number; on: readonly [u: number, y: number, v: number]; power: number }
const both = (u: number, v: number, high: number, on: FilmLamp['on'], power: number): FilmLamp[] => [-1, 1].map((side) => ({ at: [side * u, v], high, on: [side * on[0], on[1], on[2]], power }))
/** Two beside the steps and two far down the square shine on the steps, and three pairs behind the press on the carpet before them. Whatever they light reads them from here. */
export const FILM_LAMPS: readonly FilmLamp[] = [
  ...both(12.6, 5.4, 5.7, [-1.5, 2, 2.6], 210), ...both(12.9, 31, 6.4, [2, 3, 2], 560),
  ...both(11, 14.5, 5.4, [1, 0, 13], 190), ...both(11, 24, 5.4, [1, 0, 23.5], 190), ...both(11.2, 38.5, 5.4, [0, 0, 34], 150),
]

/** Where one looks from. Whoever stands near one of these is drawn more finely. */
export const VIEWS = {
  door: { from: [-1.5, 2.2, 38], to: [0.6, 6.6, 0], lens: 44 },
  top: { from: [0, 5.55, -3.4], to: [7, 1, 42], lens: 50 },
  garden: { from: [-35, 2.7, 51], to: [5, 7.3, -2], lens: 41 },
  sea: { from: [-7, 3.4, -137], to: [176, 9, -470], lens: 38 },
  beach: { from: [-200, 25, 66], to: [-62, 3, -44], lens: 38 },
} satisfies Record<string, Eye>

/** What is built goes by these few names, as all that share a finish under one are drawn in one go. The last is left out from far off. */
export const [NEAR, WATERSIDE, SMALL] = ['own front', 'own water side', 'garden things']
/** How many cameras may go off. */
export const FLASHES = 60
