import type { Spot } from '../../kit/building/Faces'

// Finca Cortesín in metres from the middle of its great court. The long axes stand at 11 and 101 degrees, so all of it is drawn level with them:
// u runs along 101 and v along 191, and TURN turns it. Lengths come from the brief; what it leaves open is our own and made to suit the picture.

export const TURN = -11
/** What lies at so many metres in a true direction from the court. */
export const towards = (degrees: number, metres: number): Spot => {
  const a = (degrees + TURN) * Math.PI / 180
  return [Math.sin(a) * metres, -Math.cos(a) * metres]
}

/** The main house, and its front set back between two ends. */
export const [WEST, EAST, NORTH, SOUTH] = [-17, 41, -27, 27]
export const SET_BACK = { u: 37, from: -11, to: 17 } as const
/** The court with its walk, and the narrow one. */
export const COURT = { u: [-10.5, 10.5], v: [-11.5, 11.5], walk: 3 } as const
export const NARROW = { u: [20, 24.5], v: [-10, 10] } as const
/** Floors, eaves and how steep every roof is: 20 degrees. */
export const [FIRST, SECOND, EAVES, PITCH] = [4.75, 7.75, 10.5, 0.364]
/** The seven arches: how wide, how high, and how far from one to the next. */
export const ARCH = { wide: 3, high: 4, step: 3.95, deep: 0.5, middle: 3 } as const
export const TOWER = { at: [24.6, -7.5] as Spot, half: 3, floor: 14.3, eaves: 18.2 }
export const SECOND_HOUSE = { west: -58, east: -17, north: 3, south: 43, court: [-45, 15.5, -30, 30.5] } as const

/** Heights of the ground: the terrace before the house, the pool's terrace, and the south pool. */
export const [TERRACE, POOLSIDE, LOW_POOL] = [0, -4, -7]
/** The terrace ends in a wall, and its stairs come down to the pool. */
export const TERRACE_EDGE = 45.4
export const STAIRS = { middle: 3, half: 4.2, steps: 25, tread: 0.34 } as const
export const POOL = { u: [58.5, 73.5], v: [-17.2, 14.8], rim: 0.6, paved: 5 } as const
export const POOL_HOUSE = { u: [51, 82], v: [-43.5, -30.5], eaves: 3.2 } as const
export const LONG_HOUSE = [-3.5, -87.5, 45.5, -68.5] as const
export const SOUTH_POOL = { u: [-21.5, 29.5], v: [109.5, 120.5] } as const
export const WING = { west: -78, parts: 7, step: 16.7, back: 55 } as const
export const TABLE: Spot = [50.5, 30.5]
export const ROSE_WALK = { u: 64, from: 23, to: 83 } as const
/** One old olive by itself in gravel, and the beds before whoever arrives, each with its middle, breadth and depth. */
export const LONE: Spot = [87.2, 10]
export const BEDS: readonly [Spot, number, number][] = [[[70.6, 34.5], 3.7, 2.1], [[83.4, 28], 4.4, 1.9], [[70.8, 42.6], 2.3, 1.3]]
export const GREEN: Spot = towards(80, 125)

/** Limewash in the sun and in shade, clay, iron, and the paving. */
export const [WHITE, SHADE, STRAW, EARTHEN, FRAMES, BLACK, PAVING, SANDSTONE] = ['#e9e4da', '#cfccc8', '#cfb58c', '#b9976c', '#3b4650', '#22262e', '#cdb794', '#b8955a']
/** Where somebody arrives, and what they look at. */
export const ARRIVAL = { from: [77.5, 5, 46.5], to: [55, 4.4, -12], lens: 44 } as const
/** The palms nearest the pool, each with the height of its head: the dark water shows them. */
export const PALMS_BY_POOL: readonly (readonly [u: number, v: number, high: number])[] = [[54.3, -13.4, 5.9], [54.6, 12.4, 6.3], [52.2, -24.6, 3.3], [85.4, -37, 3], [85.4, -25, 6.2], [85.4, -12.5, 1.7], [85.4, -1, 3.4]]
