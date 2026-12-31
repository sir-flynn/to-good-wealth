// The plan and the heights of the roofs come from a public laser survey, and the heights and spacing of the windows from photographs.
// Contains Scottish Public Sector LiDAR data, Crown copyright, licensed under the Open Government Licence v3.0.
// u runs along the garden front, v towards the garden, and y up from the ground floor. Metres.
import type { Spot } from '../../kit/building/Faces'
import { wall, type Opening, type Wall } from '../../kit/building/Walls'

export const HARL = '#8a867b'
export const BUFF = '#a0937b'
export const BAY = '#a99a7a'
export const SLATE = '#474a4e'
export const WHITE = '#e2e1da'
export const LEAD = '#6d7076'
export const CHIMNEY = '#625c51'
export const RUBBLE = '#6d5145'
export const GREEN = '#163632'
export const BLOCKS = '#b3a284'
export const REVEAL = '#b29d79'
export const SHADED = '#8d7e67'

/** The eaves and the flat lead deck of the roof, of the high part and of the lower wings. */
export const EAVE = 12.75
export const DECK = 18.85
export const LOW_EAVE = 9.5
export const LOW_DECK = 15.35
/** Where walls begin, below the ground. */
export const FOOT = -0.6
/** The top of the walls, under the cornice. */
export const under = (eave: number) => eave - 0.5

export interface Row { y0: number; y1: number; w: number; floor: number }
/** The rows of windows of the high part. */
export const GROUND: Row = { y0: 1.15, y1: 4.2, w: 1.22, floor: 0 }
export const FIRST: Row = { y0: 6.35, y1: 8.6, w: 1.18, floor: 1 }
export const SECOND: Row = { y0: 10.02, y1: 11.9, w: 1.16, floor: 2 }
/** And of the lower wings. */
export const LOW_GROUND: Row = { y0: 1.55, y1: 4.1, w: 1.2, floor: 0 }
export const LOW_FIRST: Row = { y0: 5.75, y1: 7.55, w: 1.2, floor: 1 }

/** Outlines, clockwise as seen from above. This one starts at the north-west. */
export const HIGH: Spot[] = [
  [-5.9, -2.2], [8, -2.2], [8, 30.8], [25.6, 30.8], [25.6, 69.8], [61.8, 69.8], [61.8, 30.5], [77.6, 30.5], [77.6, 88], [69.1, 88], [69.1, 89.9],
  [60.4, 89.9], [60.4, 88], [23.3, 88], [23.3, 89.9], [14.6, 89.9], [14.6, 88], [9.2, 88], [9.2, 44.6], [-5.9, 44.6],
]
export const LOW_NORTH_WEST: Spot[] = [[-45.2, 0.9], [-5.9, 0.9], [-5.9, 15.6], [-34.4, 15.6], [-34.4, 16.6], [-45.2, 16.6]]
export const LOW_NORTH_EAST: Spot[] = [[77.6, 28.2], [91.8, 28.2], [91.8, -2.9], [106, -2.9], [106, 42.4], [77.6, 42.4]]
export const TOWER: Spot[] = [[8.2, 63.9], [16.4, 63.9], [16.4, 71.7], [8.2, 71.7]]
/** The wing of 2002, which stands on a curve. */
export const NEW_WING: Spot[] = [
  [-118.8, -11.5], [-102.6, -16], [-86.8, -19.2], [-72.5, -21.9], [-58.1, -23.4], [-57, 2.3], [-67.3, 3.3], [-77.9, 4.5], [-86.1, 5.3], [-95.4, 7.3], [-102.8, 8.8], [-113, 12.6],
]
/** The middle of the garden front, and of the round room that stands out from it. */
export const MIDDLE = 41.85
export const ROTUNDA: Spot = [MIDDLE, 89.9]
export const ROTUNDA_RADIUS = 13.25
/** Its terrace, a step above the lawn. */
export const TERRACE_RADIUS = 19
export const TERRACE = 0.12

/** One side of an outline. */
export const side = (outline: readonly Spot[], i: number): Wall => wall(outline[i], outline[(i + 1) % outline.length])

/** A window of a row with its middle at a u or a v, whichever the wall runs with. */
export const windowAt = (W: Wall, row: Row, place: number, more: Partial<Opening> = {}): Opening => ({ ...row, s: W.along(place), ...more })

/** So many places, evenly from one to another. */
export const spread = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => from + (to - from) * i / (count - 1))
