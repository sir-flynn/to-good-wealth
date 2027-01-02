import type { Spot } from '../../kit/building/Faces'

// The Hall of Mosses in metres, as the brief tells of it: u is east, v is south, and a spot is told as so many metres out at so many degrees
// from north. Where a thing hid another from the door it was moved a little, and the report says which.

const RAD = Math.PI / 180
export const spot = (out: number, bearing: number): Spot => [out * Math.sin(bearing * RAD), -out * Math.cos(bearing * RAD)]
/** The same from a spot of its own. */
export const beyond = ([u, v]: Spot, out: number, bearing: number): Spot => [u + out * Math.sin(bearing * RAD), v - out * Math.cos(bearing * RAD)]

/** The floor of the forest is ours. The land is let down by this much for it, so that creek and hollows have room. */
export const LIFT = 1.1
/** Our own trees stand as far as this. What is beyond is the survey's. */
export const OURS = 125
/** The sun at ten on a May morning: east, up, south. The shafts of light follow it. */
export const SUN = { bearing: 110, up: 43 }

/** The hall: an oval along 105 degrees, its middle, and half its length and width. */
export const HALL = { at: spot(12, 105), way: 105, long: 17, wide: 9 }
/** A spot of the hall: along it, and to its right. */
export const inHall = (along: number, right: number): Spot => beyond(beyond(HALL.at, along, HALL.way), right, HALL.way + 90)

/** The Sitka spruce: its foot, its height, how thick at the breast and at the ground, and where its boughs begin. */
export const GIANT = { at: spot(9, 62), high: 78, breast: 1.8, foot: 3.2, boughs: 28, roots: 7 }
/** Two maples that meet over the path, hung with moss. */
export const ARCH = { at: spot(25.6, 98), way: 92, clear: 4.2, half: 2.7 }

export const PATH: readonly Spot[] = [spot(44, 288), spot(33, 287), spot(22, 285), spot(14, 281), spot(4.4, 272), spot(6.4, 104), spot(16.4, 102), ARCH.at, spot(33.5, 92), spot(40, 90)]
/** The loop that the path joins. */
export const LOOP: readonly Spot[] = [beyond(spot(40, 90), 66, 194), beyond(spot(40, 90), 24, 198), spot(40, 90), beyond(spot(40, 90), 24, 10), beyond(spot(40, 90), 66, 14)]

/** The spring creek, four metres wide, and the log that lies over it. */
export const CREEK = { at: spot(18, 225), way: 120, wide: 4, deep: 0.55 }
export const BRIDGE = { from: beyond(CREEK.at, 7.2, 120 + 32), way: 210, long: 9, thick: 0.42 }
/** Planks over wet ground, from the open gate to the log. */
export const GATE: Spot = spot(24, 270)
export const WALK: readonly Spot[] = [GATE, beyond(GATE, 7, 112), beyond(GATE, 14.6, 119), beyond(GATE, 21.6, 122)]
export const WALK_WIDE = 1.4

/** The fallen spruce with young trees on its back, a plate of roots, five trunks in a line, and the elk. */
export const NURSE = { at: spot(16, 140), way: 128, long: 24, thick: 0.65 }
export const PLATE = { at: spot(25, 148), way: 335, high: 4.5 }
export const ROW = { at: spot(34, 20), way: 100, apart: 3, count: 5 }
export const ELK: { at: Spot; way: number } = { at: spot(33, 54), way: 205 }

/** What the eye rests on from the door, and how far off it is: a hand leads the camera round it. */
export const REST = { at: beyond(spot(14, 280), 11, 97), away: 11 }
/** Where somebody stands to look, and at what: nothing grows between. */
export const SIGHTS: readonly (readonly [from: Spot, to: Spot])[] = [
  [spot(14, 280), ARCH.at], [spot(14, 280), ELK.at], [spot(9, 262), GIANT.at], [beyond(ELK.at, 15, 225), ELK.at], [beyond(GATE, 7, 286), beyond(GATE, 8, 116)], [beyond(CREEK.at, 6, 318), beyond(CREEK.at, 12, 124)],
  [beyond(GIANT.at, 7, 245), GIANT.at], [beyond(GIANT.at, 5, 330), GIANT.at], [beyond(NURSE.at, 4.2, 222), beyond(NURSE.at, 11, NURSE.way)], [beyond(NURSE.at, 4.2, 222), PLATE.at], [beyond(ARCH.at, 9, 274), ARCH.at],
]

/** Colours in shade. Moss is gold and olive, and green only where light goes through it. */
export const MOSS = { body: '#8a8f3a', lit: '#c3c04a', shade: '#4f5a2a', dry: '#8f7a3c' }
export const [MAPLE_BARK, SPRUCE_BARK, HEMLOCK_BARK, CEDAR_BARK, RED_WOOD, PLANK, GRAVEL] = ['#5a4a3f', '#6f5f58', '#6a5548', '#7a5644', '#8a5136', '#9a8f83', '#8f8577']
export const [MAPLE_LEAF, SORREL, FERN] = ['#a9bd52', '#74893c', '#6f7d38']

/** The cells of our sheet of leaves. */
export const CELL = { beard: 0, string: 1, fern: 2, maple: 3, bough: 4, sorrel: 5, fur: 6, bush: 7 } as const
