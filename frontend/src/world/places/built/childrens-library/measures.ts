import type { PlaceDetail } from '../../detail'
import type { Spot } from '../../kit/building/Faces'

// The library in metres, from its middle; u is east, v is south, and nought is the quay. Directions are degrees from true north. The building is
// drawn from the way each of its seven sides faces and how far out it lies, clockwise from the north.

const RAD = Math.PI / 180
const way = (degrees: number): Spot => [Math.sin(degrees * RAD), -Math.cos(degrees * RAD)]
export const bearing = (degrees: number, away: number): Spot => [way(degrees)[0] * away, way(degrees)[1] * away]

/** The corners of a ground whose sides face these ways and lie so far out. Side i runs from corner i to the next. */
export function ringOf(facing: readonly number[], out: readonly number[]): Spot[] {
  return facing.map((f, i) => {
    const before = (i + facing.length - 1) % facing.length
    const [[a, b], [c, d]] = [way(facing[before]), way(f)]
    const det = a * d - b * c
    return [(out[before] * d - b * out[i]) / det, (a * out[i] - c * out[before]) / det]
  })
}

/** The quay lies towards the north-east: `r` is how far out that way, `s` how far to the left of whoever stands on the water and looks in. */
export const TOWARDS = 48
const [OUT, LEFT] = [way(TOWARDS), way(TOWARDS + 90)]
export const quay = (r: number, s: number): Spot => [OUT[0] * r + LEFT[0] * s, OUT[1] * r + LEFT[1] * s]
/** The turn of a thing that looks that way, for what is made facing south. */
export const turnTo = (degrees: number) => (180 - degrees) * RAD

const SIDES = [355, 78, 142, 171, 232, 263, 321]
const REACH = [52.8, 54.3, 58.4, 54.7, 59.3, 56.1, 60.4]
/** The widest part of the slice, and the glass rooms that stand back under it. */
export const SLICE = ringOf(SIDES, REACH)
export const HALL = ringOf(SIDES, [43, 45, 50, 46, 49, 47, 51])
/** The deck round them, cut off in the north-east, where the bear sits. */
export const DECK_RING = ringOf([355, 48, 78, 142, 171, 232, 263, 321], [65, 80, 67, 64, 62, 68, 65, 67])
/** What stands under the deck. */
export const UNDER = ringOf([355, 48, 78, 142, 171, 232, 263, 321], [56, 70, 56, 55, 53, 57, 55, 58])

/** Heights: the harbour and its bed, the deck, the floor over it, the ceiling under the slice, and the roof. */
export const [SEA, BED, DECK, FLOOR, CEILING, ROOF] = [-2.5, -4.8, 5.5, 9.5, 13.5, 20]

/** The edges of the quay: in the north, the north-east, the east, and the south, where the river runs out. */
export const EDGE = { north: -88, out: 99, east: 98, south: 74, west: -38 }
/** The river's other bank, and how far the land behind it reaches into the harbour. */
export const BANK = { north: 108, east: 236 }
/** How far inland a spot lies, or how far out in the water for less than nought. */
export function dry(u: number, v: number): number {
  const ours = Math.min(v - EDGE.north, EDGE.out - (u * OUT[0] + v * OUT[1]), EDGE.east - u, EDGE.south - v)
  const town = Math.min(EDGE.west - u, EDGE.south - v)
  return Math.max(ours, town, Math.min(v - BANK.north, BANK.east - u), Math.min(-260 - u, 20))
}

/** The stairs in the north-east, and the new wing to the left of them: how far out its front is, and where its parts begin. */
export const STAIRS = { from: -15, to: 1, top: 80, foot: 93 }
export const WING = { front: 88, back: 79.5, story: 3, books: 14 }
export const BEAR = { at: quay(71, -6), faces: 36 }

/** How high the ground lies where this place has shaped it: it falls away behind the walls of the quay, under the slabs. */
export const laid = (u: number, v: number) => BED + (-0.1 - BED) * Math.min(1, Math.max(0, (dry(u, v) - 2) / 11))

/** The row of books from the right to the left, as it is built and as the water mirrors it. Metres. Some are bound in leather, and two are `turned`, so that they show their leaves. */
export interface Book { wide: number; high: number; deep: number; cloth: string; bands: readonly number[]; label?: string; lean?: number; leather?: boolean; turned?: boolean }
export const ROW: readonly Book[] = [
  { wide: 2.5, high: 7.4, deep: 7, cloth: '#9c3a2c', bands: [0.13, 0.34, 0.62, 0.84], label: '#2f3a70', leather: true },
  { wide: 2, high: 6.3, deep: 6.6, cloth: '#d9c9a4', bands: [0.14, 0.38, 0.62, 0.86], label: '#74405f' },
  { wide: 2.9, high: 8.5, deep: 7.4, cloth: '#2f3a70', bands: [0.12, 0.3, 0.66, 0.86], label: '#9c3a2c', leather: true },
  { wide: 2.2, high: 7, deep: 6.8, cloth: '#6f8a66', bands: [], turned: true },
  { wide: 2.3, high: 7.8, deep: 7, cloth: '#6b3552', bands: [0.12, 0.32, 0.64, 0.86], label: '#c6973f', leather: true },
  { wide: 2, high: 6.6, deep: 6.6, cloth: '#c08f35', bands: [0.16, 0.5, 0.84] },
  { wide: 2.7, high: 8.2, deep: 7.2, cloth: '#2b6460', bands: [0.13, 0.31, 0.65, 0.85], label: '#d9c9a4', leather: true },
  { wide: 2, high: 6.1, deep: 6.4, cloth: '#34437e', bands: [], turned: true },
  { wide: 2.3, high: 7.3, deep: 6.9, cloth: '#a8483a', bands: [0.14, 0.36, 0.64, 0.86], label: '#d9c9a4', lean: 7 },
]
/** The way in is a gap after so many of them, and so wide. */
export const [DOOR_AFTER, DOOR_WIDE] = [4, 3.4]

/** Everything here is cheap enough for a phone to have it as finely as a desktop. Only Low has less. */
export const finely = ({ shadows }: PlaceDetail) => shadows !== false
