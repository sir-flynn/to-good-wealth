import { Vector3 } from 'three'
import type { DreamId } from '../../net/protocol'
import { AQUALOT, DREAM_PLOTS, HOUSE_POSITION, HOUSE_SCALE, type Plot, PLOT_SCALE, standingOn, type Vec3 } from '../layout'
import { AT_SEA, type Viewing } from '../seats'

/** Pixels at each edge of the window that the interface covers. */
export interface Insets { top: number; right: number; bottom: number; left: number; /** Each edge is said by whoever covers it, so nothing has to be allowed for besides. */ whole?: boolean }
export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 }

export interface View {
  azimuth: number
  elevation: number
  /** What to look at; the points to fit are relative to it. */
  centre: Vec3
  points: Vec3[]
  nearest: number
  /** How far to let the board sink towards the bottom of any spare height, 0 to 1, to leave room for the sky. */
  sink: number
}
export interface Framing { distance: number; shiftX: number; shiftY: number }

export const FOV = 44
const RAD = Math.PI / 180
const MARGIN = 0.94
const CRAMPED_PX = { across: 280, down: 260 }
const GIFT_PX = { across: 280, down: 120 }
const CLOSE_REACH = 2.2

const TERRACE: Vec3[] = [[-6.3, 0, 5.1], [6.3, 0, 5.1], [-6.3, 0, -5.1], [6.3, 0, -5.1]]

const HOUSE_ROOF: Vec3[] = [[-5.8, 2.3, -12.9], [5, 1.3, -12.9]]

const PLINTH = 1.5 * PLOT_SCALE
/** The tallest any dream reaches. */
const DREAM_HEIGHT = 2.17 * PLOT_SCALE

/** The corners of a plinth turned so far, from the middle of it. */
const plinth = (turn: number) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]): Vec3 => [
  PLINTH * (x * Math.cos(turn) + z * Math.sin(turn)), 0, PLINTH * (z * Math.cos(turn) - x * Math.sin(turn)),
])

/** Room to each side of a gate for a dream that is entered near one of its corners. */
const TO_ONE_SIDE = 1.1
/** All six plots, up to the height of an ordinary dream. */
const DREAMS = DREAM_PLOTS.flatMap(({ position: [x, , z], rotation }) => [-1, 1].flatMap(side => plinth(rotation).flatMap(([px, , pz]) => [0, 1.5].map((y): Vec3 => [
  x + px + side * TO_ONE_SIDE * Math.cos(rotation), y, z + pz - side * TO_ONE_SIDE * Math.sin(rotation),
]))))

const around = (reach: number): Vec3[] => [[-reach, 0, reach], [reach, 0, reach], [-reach, 0, -reach], [reach, 0, -reach]]

/** How much a window is a tall one, from 0 to 1. */
function tallness(width: number, height: number, insets: Insets) {
  const aspect = (width - insets.left - insets.right) / Math.max(1, height - insets.top - insets.bottom)
  return height > width ? 1 : Math.min(1, Math.max(0, (1.35 - aspect) / 0.6))
}

/** The near view, for play: the terrace as large as the window allows, with the house and the horizon beyond it, or from higher up in a tall window. */
export function defaultView(width: number, height: number, insets: Insets): View {
  const tall = tallness(width, height, insets)
  return {
    azimuth: (-24 + 13 * tall) * RAD,
    elevation: (20.5 + 33 * tall) * RAD,
    centre: [0, 0, 0],
    nearest: 12,
    points: tall > 0.5 ? TERRACE : [...TERRACE, ...HOUSE_ROOF],
    sink: 0.8 * (1 - tall),
  }
}

/** The wide view, for looking about: the board with all six dreams round it, at the ends of their causeways. */
export function wideView(width: number, height: number, insets: Insets): View {
  const tall = tallness(width, height, insets)
  return {
    azimuth: -8 * RAD,
    elevation: (21 + 27 * tall) * RAD,
    centre: [0, 0, 0],
    nearest: 12,
    points: [...TERRACE, ...DREAMS],
    sink: 0.6 * (1 - tall),
  }
}

/** Too little of the window is left to show the whole terrace at a useful size. A gift changes spaces all round it, so that is shown whole for longer. */
export function cramped(width: number, height: number, insets: Insets, giving = false) {
  const { across, down } = giving ? GIFT_PX : CRAMPED_PX
  return width - insets.left - insets.right < across || height - insets.top - insets.bottom < down
}

/** Only what stands around the space in play. */
export const closeView = (view: View, centre: Vec3): View => ({ ...view, centre, points: around(CLOSE_REACH), nearest: 6 })

/** A closer look at a dream on a plot, from the plot's best side. */
export function dreamView(plot: Plot, dreamId: DreamId | null): View {
  const { position, rotation } = standingOn(plot, dreamId)
  return {
    azimuth: plot.azimuth,
    elevation: 14 * RAD,
    centre: position,
    nearest: 5,
    points: [...plinth(rotation), [0, DREAM_HEIGHT, 0]],
    sink: 0.25,
  }
}

/** A closer look at the house, from over the water before it. */
export const HOUSE_VIEW: View = {
  azimuth: -26 * RAD,
  elevation: 13 * RAD,
  centre: [HOUSE_POSITION[0], 0.4, HOUSE_POSITION[2] - 1.6],
  nearest: 8,
  points: [-1, 1].flatMap(side => [[side * 5.2, -0.4, 1.6], [side * 5.2, -0.4, -2.4], [side * 4.4, 1.6, -1]] as Vec3[]),
  sink: 0.25,
}

/** Round the house, its planting and the deck before it, in its own units: no eye goes in there. In front it ends at the pool, a few steps from the glass. */
const KEEP_OUT = { side: 6.9, top: 3.3, back: -5.4, front: 0.1 }

/** How near anybody may come to the house from a direction, however long the arrow that says it, so that they can look into its rooms and never stand in a wall. */
export function houseReach(from: Vector3): number {
  const [x, y, z] = HOUSE_VIEW.centre.map((at, i) => (at - HOUSE_POSITION[i]) / HOUSE_SCALE)
  const along = (towards: number, at: number, least: number, most: number) => (towards === 0 ? Infinity : ((towards > 0 ? most : least) - at) / towards)
  const { side, top, back, front } = KEEP_OUT
  return Math.min(along(from.x, x, -side, side), along(from.y, y, -Infinity, top), along(from.z, z, back, front)) * HOUSE_SCALE * from.length()
}

/** Half the length and beam of Aqualot with the line of light round her, and the height of her mast, before scaling. */
const [HALF_LENGTH, HALF_BEAM, MAST] = [6.15, 1.15, 2.6]

/** A closer look at Aqualot where she lies. */
export function aqualotView(): View {
  const { position, rotation, scale, azimuth } = AQUALOT
  const at = (x: number, y: number, z: number): Vec3 => [
    scale * (x * Math.cos(rotation) + z * Math.sin(rotation)), scale * y, scale * (z * Math.cos(rotation) - x * Math.sin(rotation)),
  ]
  const deck = [-1, 1].flatMap(x => [-1, 1].map(z => at(x * HALF_LENGTH, 0, z * HALF_BEAM)))
  // any nearer and her stern comes so close to the lens on a wide window that the framing never settles
  return { azimuth, elevation: 14 * RAD, centre: position, nearest: 8, points: [...deck, at(0, MAST, 0)], sink: 0.25 }
}

export const viewOf = ({ dreamId, plot }: Viewing): View => (dreamId === AT_SEA ? aqualotView() : dreamView(DREAM_PLOTS[plot], dreamId))

export const viewDirection = ({ azimuth, elevation }: Pick<View, 'azimuth' | 'elevation'>) =>
  new Vector3(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation))

/** How far back to stand, and how far to shift the lens (in clip units), so the points fill the clear part of the window. */
export function frame(view: View, width: number, height: number, insets: Insets): Framing {
  const back = viewDirection(view)
  const right = new Vector3(Math.cos(view.azimuth), 0, -Math.sin(view.azimuth))
  const up = new Vector3().crossVectors(back, right)
  const tan = Math.tan((FOV / 2) * RAD)
  const aspect = width / height
  const points = view.points.map(p => new Vector3(...p))
  const clearW = Math.max(0.2, (width - insets.left - insets.right) / width) * MARGIN
  const clearH = Math.max(0.2, (height - insets.top - insets.bottom) / height) * MARGIN

  const bounds = (distance: number) => {
    const xs = points.map(p => p.dot(right) / ((distance - p.dot(back)) * tan * aspect))
    const ys = points.map(p => p.dot(up) / ((distance - p.dot(back)) * tan))
    return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) }
  }

  let distance = 30
  for (let i = 0; i < 24; i++) {
    const b = bounds(distance)
    distance = Math.max(view.nearest, distance * Math.max((b.right - b.left) / 2 / clearW, (b.top - b.bottom) / 2 / clearH))
  }
  const b = bounds(distance)
  const spare = Math.max(0, clearH - (b.top - b.bottom) / 2)
  return {
    distance,
    shiftX: (insets.left - insets.right) / width - (b.left + b.right) / 2,
    shiftY: (insets.bottom - insets.top) / height - (b.bottom + b.top) / 2 - spare * view.sink,
  }
}
