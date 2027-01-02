import type { Point, Spot } from '../../kit/building/Faces'

// Wembley Stadium in metres. The pitch, the seats of each tier, the roof's 52 metres and the arch (315 long, 133 high, 7 thick, leaning 22 degrees)
// are as the stadium and its architects give them; the depths and heights of the tiers are proportion, read from pictures of its inside. The box
// is ours. u is east and v is south from the spot on the map. Heights are above the pitch, which lies four metres under the streets.

const RAD = Math.PI / 180

/** The centre spot, and the pitch about it. */
export const [CU, CV] = [3, 12]
export const PITCH = { long: 105, wide: 68 }
/** The streets and the paved deck all round, above the pitch. */
export const [STREET, DECK] = [4, 10]

/** A place on the curve that all the rows follow: where its corner or its side is, and the way out of the bowl. Spaced as the aisles are. */
export interface Station { at: Spot; out: Spot }
/** Half of its straight sides, and the radius of its corners at the front row. */
const [LONG, SHORT, CORNER] = [47.5, 25.5, 22]
const [ACROSS, DOWN, ROUND] = [7, 4, 6]

/** From the west end of the south side round by the east. Each side is a straight line, each corner a quarter of a ring. */
export const ringOf = (long: number, short: number, [across, down, round] = [ACROSS, DOWN, ROUND]): Station[] => [0, 1, 2, 3].flatMap((side) => {
  const turn = side * 90
  const way = (degrees: number): Spot => [Math.sin(degrees * RAD), Math.cos(degrees * RAD)]
  const [half, off, blocks] = side % 2 ? [short, long, down] : [long, short, across]
  const [out, along] = [way(turn), way(turn + 90)]
  const on = (t: number): Spot => [CU + out[0] * off + along[0] * half * t, CV + out[1] * off + along[1] * half * t]
  return [
    ...Array.from({ length: blocks }, (_, i): Station => ({ at: on(i / blocks * 2 - 1), out })),
    ...Array.from({ length: round }, (_, i): Station => ({ at: on(1), out: way(turn + i * 90 / round) })),
  ]
})
export const RING = ringOf(LONG, SHORT)
export const BLOCKS = RING.length
/** The block on the halfway line in the south, where our box is. */
export const OURS = 3

/** A point so many metres behind the front row at a station, or between that station and the next. */
export function behind(i: number, deep: number, y: number, along = 0, ring = RING, corner = CORNER): Point {
  const n = ring.length
  const spot = ({ at, out }: Station): Spot => [at[0] + out[0] * (corner + deep), at[1] + out[1] * (corner + deep)]
  const a = spot(ring[i % n])
  if (!along) return [a[0], y, a[1]]
  const b = spot(ring[(i + 1) % n])
  return [a[0] + (b[0] - a[0]) * along, y, a[1] + (b[1] - a[1]) * along]
}

/** How deep a row is, and the three tiers: where the first row begins, how many there are and how steep. */
export const TREAD = 0.8
export interface Tier { deep: number; y: number; rows: number; rise: number }
export const LOWER: Tier = { deep: 0, y: 1.5, rows: 26, rise: 0.3 }
export const MIDDLE: Tier = { deep: 15.7, y: 12.2, rows: 11, rise: 0.37 }
export const UPPER: Tier = { deep: 24.5, y: 23.4, rows: 30, rise: 0.63 }
/** The ring of boxes: its floor, its ceiling, how deep its balcony is, and its glass. */
export const BAND = { floor: 18, top: 22.2, deep: 24.5, glass: 27.9 }

/** The roof: its inner edge follows a ring of its own, pushed back at the ends, and its outer one is the stadium's wall. */
export const LIP = { ring: ringOf(52.5, 18.7), corner: 26, y: 48.6 }
export const OUTER = { ring: ringOf(40, 36), corner: 106, y: 51 }

/** The stadium's round wall, in finer steps, and the edge of the deck about it. */
export const WALL = ringOf(40, 36, [8, 6, 16])
export const [WALL_R, DECK_R] = [106, 132]

/** The arch: its feet, its top and how far that stands to the north of them. */
export const ARCH = { west: -155, east: 160, foot: -35, high: 133, lean: 22, thick: 3.5 }

/** Rows of the upper tier that our box takes out of its block. */
export const NOTCH = 9

/** Our box, from the front edge of its balcony to its back wall. It fills the gap between two aisles. */
export const BOX = { front: CV + 47.5 + BAND.deep, glass: CV + 47.5 + BAND.deep + 6.2, back: CV + 47.5 + BAND.deep + 12.2, half: 5.1, floor: BAND.floor, high: 3.2 }
/** The floors of its two rows, and where each stands. */
export const ROWS = [{ y: BOX.floor - 0.7, v: BOX.front + 0.95 }, { y: BOX.floor - 0.35, v: BOX.front + 2.3 }]

export const [PLUM, CREAM, RED, DARK_RED] = ['#4a2360', '#e9dfc8', '#c4161c', '#8e1015']
