import type { Spot } from '../../kit/building/Faces'
import { oval } from '../curves'

// The clubhouse and the last green, in metres: proportions read from several photographs, and the plan from what anybody may see. u is east
// and v is south, and nought is the terrace before the house.

export const [WEST, EAST, NORTH, SOUTH] = [-11, 11, -16.3, 16.3]
/** Where the parts of the west front meet, from south to north: the clock's bay, a plain one set back, the bow under its gable, and the long wall. */
export const [CLOCK, LINK, BOW] = [10.1, 6.2, -2.5]
export const MIDDLE = (LINK + BOW) / 2
/** Heights: the ledge between the floors, the floor of the balcony, the eaves, the parapet, and the top of the great gable. */
export const [LEDGE, BALCONY, EAVES, PARAPET, GABLE] = [4.8, 5, 8.4, 9.2, 12.5]
/** In the shade at noon: blocks, soot, dressed stone, slates, lead and paint. */
export const [STONE, SOOT, DRESSED, SLATE, LEAD, PAINT] = ['#9c8d75', '#7d705d', '#c0ad8d', '#50545a', '#82878c', '#e6e2d8']

/** The edge of the terrace, where the bank goes down to the course. */
export const TERRACE = -16.6
/** The last green, shaped like an egg with its blunt end to the south, and its hole. */
export const GREEN = { middle: [-41, 49] as Spot, wide: 20, deep: 21.5 }
export const PIN: Spot = [-46.5, 42.5]
/** The dip before the green that swallows short balls. */
export const DIP = { at: [-58.5, 62] as Spot, deep: 1.55, wide: 5.4 }
export const TEE = [-62, -14, -40, -2] as const
export const PRACTICE = { middle: [-54, -36] as Spot, wide: 16, deep: 11 }
/** The road that crosses the course, and how far east it goes for every metre south. */
export const WYND = { u: -160, lean: -0.17, wide: 4.4 }
/** The little bridge: its middle, and the way it runs in degrees from north. It is the one thing to turn if the map has it otherwise. */
export const BRIDGE = { at: [-286.6, 50.5] as Spot, way: 142, half: 4.5, wide: 1.25, high: 1.55 }
/** Half the width of the burn, and how far its water and its bed lie below the turf. */
export const [BURN, WATER, BED] = [1.55, 0.7, 1.15]
/** The first green, just beyond the burn, and its hole. */
export const NEXT = { middle: [-292, -12] as Spot, wide: 15, deep: 13 }
export const NEXT_PIN: Spot = [-289, -15]

/** The lane south of the green, the street that leads from it to the house, and the one that runs on along the cliffs. */
export const LANE = 83
export const STREETS: { line: Spot[]; wide: number }[] = [
  { wide: 6, line: [[120, LANE], ...oval([-180, LANE + 90], 90, 90, 180, 205, 5), [-330, 144]] },
  { wide: 7, line: [[-1.5, LANE], ...oval([26.5, 50], 28, 24, 270, 180, 9), [70, 22], [130, 27], [420, 112]] },
  { wide: 5, line: [[19, 27], ...oval([-6, -20], 25, 38, 90, 180, 8)] },
]
/** The red building at the corner, and the houses in a row along the lane. */
export const RED = { west: 10.5, north: 52.5, east: 45.5, south: 78.6 } as const
export const ROW = 88.4
export const [OBELISK, BANDSTAND]: Spot[] = [[80, 36], [77, 0]]
export const MUSEUM = [22, -67, 78, -34] as const
/** Where somebody arrives: behind the bridge, with the clubhouse over it. Then close beside it, over the burn. */
export const ARRIVAL = { from: [-312.2, 4.4, 55.2], to: [-284.3, 4.3, 52.0] } as const
export const NEAR = { from: [-297.4, 4.7, 60.6], to: [-286.2, 1.9, 51.2] } as const
