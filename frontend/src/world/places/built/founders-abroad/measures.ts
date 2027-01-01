import type { Spot } from '../../kit/building/Faces'

// A school for young businesses on a hillside in Kigali: three halls of brick, one on each of three terraces, and a yard below them. The
// school is our own. Metres from the middle of the plot. Its axes are turned so that u runs along the terraces, to the south, and v runs
// downhill, to the west, where every front looks.

/** Degrees anticlockwise from the map: v looks to 262 and u to 172. */
export const TURN = -82

/** A spot so many metres from the middle, in degrees from true north. */
export const towards = (away: number, bearing: number): Spot => {
  const a = (bearing - 172) * Math.PI / 180
  return [Math.cos(a) * away, Math.sin(a) * away]
}

/** The terraces by their height, each from its back to its front: where the street is, the two below it, and the yard. */
export const LEVELS = { a: 2, b: 0.2, c: -1.8, d: -3.8 } as const
export const EDGES = { back: -18, ab: -6, bc: 8, cd: 22, yard: 38 } as const
export const [NORTH, SOUTH] = [-28, 34]
/** The stair that climbs through the middle, from side to side. */
export const STAIR = 1.5
/** The broad steps one sits on: how high, how deep, and how many there are between two terraces. */
export const SEAT = { high: 0.5, deep: 0.9, many: 3 } as const

/** The floor of a terrace. Nothing is known of it beyond the school's own ground. */
export function terrace(u: number, v: number): number | null {
  if (u < NORTH || u > SOUTH || v < EDGES.back || v > EDGES.cd) return null
  return v < EDGES.ab ? LEVELS.a : v < EDGES.bc ? LEVELS.b : LEVELS.c
}

export interface Hall { u: number; v: number; level: number; paint: string }
/** The middle of each hall's walls. Each has a colour of its own on its steel and its doors. */
export const HALLS: readonly Hall[] = [
  { u: 13.6, v: 14, level: LEVELS.c, paint: '#4f7397' }, { u: -13.6, v: 0, level: LEVELS.b, paint: '#c98a2c' }, { u: 13.6, v: -12.9, level: LEVELS.a, paint: '#b04e34' },
]
/** Of a hall: half its length, half the depth of its walls, how far its veranda reaches, its floor over the terrace, and the wall plate. */
export const [HALF, DEEP, VERANDA, FLOOR, PLATE] = [10.5, 3, 6.1, 0.3, 3.4]
/** Metres from one post to the next. */
export const BAY = 4.2
/** The two blades of its roof, each from its low edge to its high one: how far before the middle of the walls, and how high. */
export const LONG = { low: [6.7, 2.9], high: [-0.8, 5.2] } as const
export const SHORT = { low: [-4.2, 4.6], high: [-0.45, 6.2] } as const
/** How far the roofs stand out at the ends. */
export const REACH = HALF + 1.2

export const BAKERY = { u0: 25.7, u1: 32.2, v0: 11, v1: 16.4 } as const

/** The street on the east: the school's wall, the pavement, the cycle path, and the tar between its kerbs. */
export const STREET = { wall: -19.4, walk: -23, cycle: -25, near: -25.4, far: -34.4 } as const

/** Somebody who arrives stands on the slope below the yard, to the south-west. */
export const ARRIVAL: Spot = [33, 50.4]

export const [BRICK, PALE, BURNT, BOUNDARY, STEEL, EARTH, GRASS] = ['#a9755a', '#bd8f70', '#7a4a3c', '#8d7f74', '#6e7787', '#9c6c52', '#6f8a45']
