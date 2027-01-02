import type { Spot } from '../../kit/building/Faces'

// The young founders school in metres. u runs along the street, to the east-south-east, and v towards it, to the south-south-west; nought is
// the middle of its plot, between the two iron market halls. The school is invented, in the manner of Manchester's board schools of the
// 1890s: red brick, buff stone, curly gables. The sizes of the halls and of the towers are those that anybody may look up, to a metre or two.

/** Degrees that the street is turned from the map. */
export const TURN = -23

/** The plot, and the lines of the street: its wall, both kerbs and the fronts opposite. */
export const PLOT = { west: -22.5, east: 22.5, north: -25.5, south: 17.5 } as const
export const STREET = { kerb: 21, over: 30, fronts: 33.5, west: -126, east: 91 } as const
/** The street behind, and Deansgate. */
export const BACK = [-37.5, -25.5] as const
export const DEANSGATE = [91, 109] as const
/** How much higher a pavement lies than the road. */
export const KERB = 0.13

/** The school: its main range, the wings at its ends, and the bay of the exchange hall in the middle. */
export const SCHOOL = { end: 20.5, back: -10.5, front: -0.5, inner: 13, wing: 2, bay: 7.5, hall: 3.5 } as const
/** Floors, eaves, ridges, and how high the gables reach. */
export const FLOORS = [1, 5.4, 9.6] as const
export const [EAVES, RIDGE, WING_RIDGE, GABLE, WING_GABLE] = [13.6, 19, 18, 23, 20]
export const WING_MIDDLE = (SCHOOL.end + SCHOOL.inner) / 2
/** Clockwise as seen from above, from the east end of the south front. */
export const OUTLINE: Spot[] = (() => {
  const { end, back, front, inner, wing, bay, hall } = SCHOOL
  return [[end, wing], [inner, wing], [inner, front], [bay, front], [bay, hall], [-bay, hall], [-bay, front], [-inner, front], [-inner, wing], [-end, wing], [-end, back], [end, back]]
})()
export const DOORS = { wide: 9, high: 3.6 } as const
export const BOARD = { wide: 12.6, foot: 5.75, high: 6.4 } as const
export const TURRET: Spot = [0, -4.6]
export const ROUND = { y: 16.9, radius: 1.6 } as const

/** What stands in the yard. */
export const RING: Spot = [0, 10.6]
export const TALK: Spot = [10.4, 13.3]
export const GATE = 1.7

/** The market halls, from corner to corner. */
export const UPPER = { u0: 35, u1: 79, v0: -22.5, v1: 17.5 } as const
export const LOWER = { u0: -108.5, u1: -33.5, v0: -25.5, v1: 17.5 } as const
export const HALL = { eaves: 9, screen: 3, nave: 10.9, ridge: 14 } as const
export const LIBRARY = { u0: 67, u1: 91, v0: -64.5, v1: -37.5 } as const

/** The tall ones on the skyline. */
export const BEETHAM: Spot = [155, 38]
export const GARDEN = { u0: -62, u1: -20, v0: 33.5, v1: 92 } as const
/** Limes round three sides of the gardens. */
export const LIMES: Spot[] = [GARDEN.u0 + 3.4, GARDEN.u1 - 4.4].flatMap((u, i) => Array.from({ length: 5 - i }, (_, n): Spot => [u + n % 2, 40 + i + n * 12])).concat([-46, -34].map((u) => [u, 88]))

export const PAINT = {
  brick: '#835747', stone: '#c9b893', foot: '#a8946f', slate: '#4d5058', white: '#e6e1d4', iron: '#23252a', timber: '#8a5f3c',
  sett: '#77736c', flag: '#9a958a', path: '#aba594', green: '#2f4a4c', cream: '#d3c8ac', sheet: '#82888a', buff: '#b49b74',
} as const

/** Where somebody arrives. */
export const ARRIVAL = { from: [-39.8, 5.2, 27.8], to: [0.8, 18.1, 10.4], lens: 59 } as const
