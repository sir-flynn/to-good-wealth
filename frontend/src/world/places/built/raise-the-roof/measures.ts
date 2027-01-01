import type { Point, Spot } from '../../kit/building/Faces'
import type { PlaceDetail } from '../../detail'
import { sunAt } from '../../light/sun'

// Biete Ghiorgis at Lalibela in metres, and the roof that our dream puts over it. What is said of the church is from what has been published of it:
// a cross twelve metres by twelve, cut down out of one rock, in a pit 22 across. The rest is proportion, read from several photographs.
// The axes lie along the church: u runs with its east arm, a little south of east, and v with its south arm. Heights are from its roof,
// which is level with the rock about it.

export const TURN = -10
/** From the middle to the end of an arm, and half the width of one. */
export const [REACH, ARM] = [6, 2.6]
/** The foot of its walls, the top of each of its three steps, and the floor of the pit. */
export const [FOOT, FLOOR] = [-10.5, -12]
export const STEPS = [-10.5, -10.85, -11.2]
/** The mouldings that run right round it. */
export const COURSES = [-2.4, -5, -7.2]
/** Its walls lean in by one in so many. */
export const LEAN = 40
export const PIT = 11
/** The rock climbs to the north-east by so much for each metre. */
const SLOPE = 0.215
const UPHILL: Spot = [0.574, -0.819]
/** Without the small humps of the rock. */
export const plane = (u: number, v: number) => SLOPE * (u * UPHILL[0] + v * UPHILL[1])

/** The new roof: its eaves and ridge, half the width of an arm, how far its arms and its masts stand out. */
export const [EAVES, RIDGE, SPAN, GABLE, MAST] = [6, 8, 3.6, 14.2, 13.1]
/** The trench by which one comes down, from the open rock in a bend to a gap in the western wall of the pit, and a little way on into it. */
export const TRENCH: Spot[] = Array.from({ length: 15 }, (_, i): Spot => {
  const t = i / 14
  const at = (a: number, b: number, c: number) => a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t
  return [at(-23.5, -19.7, -9.4), at(23, 12.9, 6.25)]
})
/** Half its width so far along it: it opens towards the pit. */
export const trenchHalf = (along: number) => 1.1 + 0.8 * Math.min(1, Math.max(0, along * 2 - 0.9)) ** 2
/** The low wall about it all stands on this oval of a square. */
export const RING = 17.5

/** Late on an afternoon in June: twenty days into the rains, and the sun comes out under them. */
export const [DAY, SUN_UP, LATITUDE] = [172, 31, 12]
/** The way to the sun, in our own axes. */
export const TO_SUN = ((): Point => {
  const [x, y, z] = sunAt(LATITUDE, DAY, SUN_UP)
  const a = TURN * Math.PI / 180
  return [x * Math.cos(a) - z * Math.sin(a), y, z * Math.cos(a) + x * Math.sin(a)]
})()

/** 0 on the weakest laptops, 1 on a phone, 2 at Medium and 3 above it. */
export type Fine = 0 | 1 | 2 | 3
export const fineOf = ({ shadows, garden, corners }: PlaceDetail): Fine => (corners ? 3 : garden === 'whole' ? 2 : shadows ? 1 : 0)

/** Round the church as seen from above, clockwise from the west corner of its north arm. */
export const cross = (reach: number, arm: number): Spot[] => [[-arm, -reach], [arm, -reach], [arm, -arm], [reach, -arm], [reach, arm], [arm, arm], [arm, reach], [-arm, reach], [-arm, arm], [-reach, arm], [-reach, -arm], [-arm, -arm]]
