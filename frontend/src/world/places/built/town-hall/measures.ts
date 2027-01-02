import type { Spot } from '../../kit/building/Faces'
import { axesOf } from '../ground'

// The Old Town Hall and its market place in metres. Plan, heights and counts are from public listings and proportions read from photographs; what
// nobody writes down is our own choice. The front with the clock looks along v, which is a little south of west; u is to the right of whoever looks
// at it. Heights are from the ground under the middle of the hall.

export const TURN = -81
/** Half its width and half its length. */
export const [HALF, LONG] = [4.5, 5.5]
/** The open floor, the heads of the columns, the top of the beam on them, the eaves, and the top of the cornice. */
export const [FLOOR, HEADS, BEAM, EAVES, CORNICE] = [1, 5.2, 5.75, 9.72, 10.16]
/** How steep its gables are, and how far the cornice stands out. */
export const [PITCH, OUT] = [Math.tan(22 * Math.PI / 180), 0.42]
export const RIDGE = CORNICE + (HALF + OUT) * PITCH
/** The middle of the turret, behind the gable of the front. */
export const TURRET = LONG - 1.35
/** The bands of the market place, by v: the street behind the hall, the foot of the steps, the drain, the lane, and the fronts beyond it. */
export const [BACK, STREET, STEPS, DRAIN, LANE, WEST] = [-10.4, -5.8, 8.5, 21.3, 25, 25.4]
export const [HONEY, PALE, STAIN, MOULD] = ['#a98b66', '#b7a384', '#86715a', '#a38c6c']
export const [IRON, BOTTLE, LINEN] = ['#1b1c1e', '#1e3b2d', '#e6e1d3']
/** What the bunting and the cloths are made of: plum, cream, blue, mustard. */
export const CLOTHS = ['#6d2f4f', '#e6dcc0', '#3f6c96', '#c89a35']

/** The ground along v: up the cliff in the east, level in the street, down over the square, and on to the river. */
const LIES: readonly Spot[] = [[-60, 13.4], [-24, 4.2], [-16, 2.1], [BACK, 0.95], [-5.6, 0.84], [5.5, -0.34], [STEPS, -0.5], [DRAIN, -2.3], [WEST, -2.6], [34, -3.6], [46, -5.9], [58, -7.4]]
/** How high the paving lies. It leans a little to the north as well. */
export function lie(u: number, v: number) {
  const i = Math.max(1, Math.min(LIES.length - 1, LIES.findIndex(([at]) => at >= v) < 0 ? LIES.length - 1 : LIES.findIndex(([at]) => at >= v)))
  const [[a, low], [b, high]] = [LIES[i - 1], LIES[i]]
  return low + (high - low) * Math.min(1, Math.max(0, (v - a) / (b - a))) + 0.006 * u
}
/** The land of the map lies this much under our paving. */
export const UNDER = 0.4
/** What we have built and paved ourselves. */
export const OURS = { u: 46, v0: -24, v1: 60 } as const

/** The spot at so many degrees from north and so many metres from the hall. */
export const towards = (bearing: number, far: number): Spot => {
  const a = bearing * Math.PI / 180
  return axesOf(TURN).toBuilding(Math.sin(a) * far, -Math.cos(a) * far)
}
/** The level of the sea and the harbour. */
export const SEA = -9.6
