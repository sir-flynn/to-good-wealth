import type { Spot } from '../../kit/building/Faces'

// The harbour of Portofino in metres, from the yacht: u is east, v is south, and nought is the water. Distances and directions are from a
// map, heights are read from photographs, and the rest is judged by eye.

const RAD = Math.PI / 180
/** The floor of the sea wherever somebody may stand over it, the quays over the water, and the ground that is laid under them. */
export const [SEABED, QUAY, UNDER] = [-3, 1.1, 0.5]
/** The way a compass bearing goes. */
export const towards = (bearing: number): Spot => [Math.sin(bearing * RAD), -Math.cos(bearing * RAD)]
const step = ([u, v]: Spot, bearing: number, by: number): Spot => [u + towards(bearing)[0] * by, v + towards(bearing)[1] * by]

/** The long row stands on an arc that bulges a little to the water: it faces 147 degrees in the east and 192 by the square. */
export const ROW = { middle: [-73, -257.2] as Spot, radius: 191, from: 147, to: 192, deep: 7.4 } as const
/** A spot before or behind the row, by the way it faces there. */
export const onRow = (bearing: number, out = 0): Spot => step(ROW.middle, bearing, ROW.radius + out)
/** The little square is open to the water in the east. */
export const SQUARE = { east: -107, west: -141, north: -66, south: -18.5 } as const
/** The corners round it, and the row that goes on along the south. */
export const [CORNER_NW, CORNER_SW, CORNER_S]: Spot[] = [[-141, -64.6], [-142, -21], [-112, -17.5]]
export const SOUTH_ROW = { from: CORNER_S, way: 135, long: 58, deep: 6 } as const
export const SOUTH_END = step(SOUTH_ROW.from, SOUTH_ROW.way, SOUTH_ROW.long)

/** The hills that hold the harbour, as round as they are drawn: the one behind the row, and the nearest in the south. */
export const NORTH_HILL = { at: ROW.middle, r: ROW.radius + ROW.deep }
export const SOUTH_SHORE = { at: [-30, 140] as Spot, r: 104 }

/** How the yacht lies: her middle at nought, her bow to 250 degrees. */
export const HEADING = 250

export const GREEN = '#2f5140'
export const CREAM = '#dbceb2'
/** One house of a row: metres across and up, its colour, and what sets it apart. */
export interface House {
  wide: number
  high: number
  wall: string
  /** Windows across. */
  bays: number
  /** The blind over its shop. */
  blind?: string
  /** Lines painted at each floor, in this colour. */
  bands?: string
  /** Corner blocks are painted on it. */
  blocks?: boolean
  /** Gables are painted over the windows of this floor. */
  gables?: number
  /** An iron balcony at this floor. */
  balcony?: number
  terrace?: boolean
  tiles?: boolean
  washing?: number
  flank?: string
}
const [OCHRE, ROSE, GREY, OXBLOOD, STRAW, CORAL, DEEP, SALMON, PALE, EARTH] = ['#cf9f58', '#cb8f7c', '#c0b6a2', '#8d423a', '#d6b374', '#bf7459', '#c8934a', '#d69c80', '#d5c08f', '#a95f48']
const [WHITE, MOSS, SAND] = ['#ddd4c0', '#3f6a50', '#d8c79f']
const BROWN = '#8d5f3e'

/** The north quay, from its eastern end to the square. */
export const NORTH_HOUSES: readonly House[] = [
  { wide: 6.6, high: 15, wall: OCHRE, bays: 2, bands: WHITE, blind: WHITE, terrace: true },
  { wide: 7, high: 17, wall: ROSE, bays: 3, blocks: true, blind: MOSS, balcony: 1 },
  { wide: 5.8, high: 16, wall: GREY, bays: 2, bands: BROWN, blind: SAND },
  { wide: 7.4, high: 18, wall: OXBLOOD, bays: 3, bands: WHITE, gables: 2, blind: WHITE, terrace: true },
  { wide: 5.6, high: 14, wall: STRAW, bays: 2, blocks: true, washing: 2, tiles: true },
  { wide: 7.2, high: 19, wall: CORAL, bays: 3, bands: WHITE, balcony: 2, blind: MOSS },
  { wide: 7.8, high: 21, wall: DEEP, bays: 3, blocks: true, gables: 1, bands: WHITE, blind: WHITE, flank: OXBLOOD },
  { wide: 6.4, high: 18, wall: SALMON, bays: 2, bands: WHITE, blind: SAND, terrace: true },
  { wide: 6.2, high: 17, wall: PALE, bays: 2, blocks: true, blind: MOSS, balcony: 1 },
  { wide: 7.6, high: 20, wall: EARTH, bays: 3, bands: SAND, gables: 3, blind: WHITE },
  { wide: 6, high: 18, wall: STRAW, bays: 2, bands: BROWN, washing: 3, blind: SAND },
  { wide: 7, high: 17, wall: ROSE, bays: 3, blocks: true, bands: WHITE, blind: MOSS, terrace: true },
  { wide: 5.8, high: 16, wall: OCHRE, bays: 2, gables: 1, blind: WHITE, balcony: 2 },
  { wide: 7.4, high: 18.5, wall: PALE, bays: 3, bands: EARTH, blind: MOSS, tiles: true },
  { wide: 6.2, high: 17, wall: CORAL, bays: 2, blocks: true, blind: SAND },
  { wide: 7, high: 15, wall: GREY, bays: 3, bands: ROSE, gables: 1, blind: WHITE, terrace: true },
  { wide: 6.6, high: 18, wall: SALMON, bays: 2, bands: WHITE, balcony: 1, blind: MOSS },
  { wide: 6.8, high: 19, wall: DEEP, bays: 3, blocks: true, blind: WHITE },
  { wide: 5.8, high: 16, wall: OXBLOOD, bays: 2, bands: SAND, blind: SAND, tiles: true },
  { wide: 7, high: 17.5, wall: STRAW, bays: 3, bands: WHITE, gables: 2, blind: MOSS },
  { wide: 6.4, high: 15.5, wall: EARTH, bays: 2, blocks: true, blind: WHITE, terrace: true },
  { wide: 7.4, high: 17, wall: PALE, bays: 3, bands: BROWN, balcony: 1, blind: SAND },
]
/** Round the square: its north, its west and its south side. */
export const SQUARE_HOUSES: readonly (readonly House[])[] = [[
  { wide: 7, high: 16, wall: ROSE, bays: 3, bands: WHITE, blind: WHITE },
  { wide: 6.6, high: 14, wall: OCHRE, bays: 2, blocks: true, blind: MOSS, balcony: 1 },
  { wide: 7.4, high: 15.5, wall: CORAL, bays: 3, bands: WHITE, blind: WHITE, terrace: true },
  { wide: 7.6, high: 13, wall: STRAW, bays: 3, bands: BROWN, blind: SAND },
], [
  { wide: 7, high: 15, wall: SALMON, bays: 3, blocks: true, blind: WHITE, tiles: true },
  { wide: 7.4, high: 17, wall: PALE, bays: 3, bands: WHITE, gables: 2, blind: MOSS },
  { wide: 6.4, high: 14, wall: OXBLOOD, bays: 2, bands: SAND, blind: WHITE, balcony: 1 },
  { wide: 7.6, high: 16, wall: DEEP, bays: 3, blocks: true, blind: SAND },
  { wide: 7, high: 13.5, wall: GREY, bays: 3, bands: ROSE, blind: MOSS, terrace: true },
  { wide: 7.8, high: 15, wall: EARTH, bays: 3, bands: WHITE, blind: WHITE },
], [
  { wide: 7.6, high: 13, wall: OCHRE, bays: 3, bands: WHITE, blind: SAND },
  { wide: 7, high: 14.5, wall: ROSE, bays: 3, blocks: true, blind: WHITE, tiles: true },
  { wide: 7.4, high: 13, wall: PALE, bays: 3, bands: BROWN, blind: MOSS },
  { wide: 8, high: 14, wall: CORAL, bays: 3, bands: WHITE, blind: WHITE, balcony: 1 },
]]
export const SOUTH_HOUSES: readonly House[] = [
  { wide: 7.4, high: 14, wall: STRAW, bays: 3, blocks: true, blind: MOSS },
  { wide: 6.6, high: 12.5, wall: EARTH, bays: 2, bands: WHITE, blind: WHITE, terrace: true },
  { wide: 8, high: 13.5, wall: SALMON, bays: 3, bands: WHITE, gables: 1, blind: SAND },
  { wide: 6.4, high: 11, wall: DEEP, bays: 2, blocks: true, blind: WHITE, washing: 2 },
  { wide: 7.6, high: 13, wall: GREY, bays: 3, bands: BROWN, blind: MOSS, tiles: true },
  { wide: 7, high: 12, wall: OXBLOOD, bays: 3, bands: SAND, balcony: 1, blind: WHITE },
  { wide: 7.4, high: 11, wall: OCHRE, bays: 3, bands: WHITE, blind: SAND },
  { wide: 7.6, high: 10.5, wall: ROSE, bays: 3, blocks: true, blind: WHITE, terrace: true },
]
/** Where each house of a row begins and ends, as shares of the whole. */
export function shares(houses: readonly House[]): [number, number][] {
  const all = houses.reduce((sum, { wide }) => sum + wide, 0)
  let from = 0
  return houses.map(({ wide }) => [from, from += wide / all])
}
