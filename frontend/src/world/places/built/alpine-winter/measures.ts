import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'

// A winter above Zermatt: an old stone castle of our own on real ground, and the Matterhorn across the valley. Directions and distances are
// what anybody finds in print; the castle is the one on the board at forty metres to its unit. u runs along the castle's front, v from its
// gate to its back.

/** The front of the castle looks 20 degrees east of north, so its axes lie 20 degrees clockwise of the map. */
export const TURN = -20
const RAD = Math.PI / 180
/** The spot so many metres off in a true direction, in the place's own axes. */
export const way = (bearing: number, far: number, [u, v]: Spot = [0, 0]): Spot => [u + Math.sin((bearing + TURN) * RAD) * far, v - Math.cos((bearing + TURN) * RAD) * far]
/** The true direction of a spot from the castle. */
export const bearingOf = (u: number, v: number) => (Math.atan2(u, -v) / RAD - TURN + 360) % 360

/** Metres above the sea of the ground at the spot, which is nought here. */
export const ABOVE_SEA = 1750
/** The levelled top of the knoll, and the landing place on its bench. */
export const COURT = 9
export const PAD: Spot = [-21, -43]
export const [PAD_LEVEL, PAD_WIDE] = [-1, 10]
/** How far below it the spur ends where the view of it stands. */
export const SPUR = 3.5

/** The castle on its plan. Towers: middle, radius, height of wall. */
export const KEEP = { at: [11.4, 7.6] as Spot, half: 5.2, high: 21 }
export const HALL = { west: -13, east: 6.2, front: 2.6, back: 12.2, eaves: 10, ridge: 18 }
export const TOWERS = { left: { at: [15.4, -10.6] as Spot, r: 3.2, high: 13 }, right: { at: [-16, -10.6] as Spot, r: 3.4, high: 11 }, slender: { at: [-17.2, 6.4] as Spot, r: 2.6, high: 17 } }
export const GATE = { u: -1.8, v: -13.2, half: 3.6, deep: 3.6, high: 9, wide: 4, spring: 3.6 }
export const WALL = { high: 5.6, thick: 1.7, front: -11.4 }
export const FIRE: Spot = [-1.4, -5]

/** The parish church in the valley. */
export const CHURCH = way(277, 605)

export const SUMMIT = { at: way(237.5, 8800), y: 4478 - ABOVE_SEA }

/** Where somebody arrives, and the spot they look at. */
export const EYE: Spot = way(35, 116)
export const AIM: Spot = way(228.5, 115, EYE)

/** And where, on a screen held upright. */
export const TALL: Spot = way(48, 124)

/** The pack's own ground is let down by so much, out of the way of the snow that is laid over it. */
export const sunk = (u: number, v: number) => {
  const r = Math.hypot(u, v)
  return 1.9 * smooth(130, 330, r) + 14 * smooth(330, 700, r) + 70 * smooth(700, 3000, r) + 120 * smooth(3000, 8000, r)
}
