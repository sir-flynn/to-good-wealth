import { Vector3 } from 'three'
import { AQUALOT, DREAM_PLOTS, type Plot, PLOT_SCALE, type Vec3 } from '../layout'
import { AT_SEA, type Viewing } from '../seats'

/** Pixels at each edge of the window that the interface covers. */
export interface Insets { top: number; right: number; bottom: number; left: number }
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
const HOUSE_ROOF: Vec3[] = [[-5.8, 2.3, -9.5], [5, 1.3, -9.5]]

const PLINTH = 1.5 * PLOT_SCALE
/** The tallest any dream reaches. */
const DREAM_HEIGHT = 2.17 * PLOT_SCALE

/** The corners of a plot's plinth, from the middle of it. */
const plinth = ({ rotation }: Plot) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]): Vec3 => [
  PLINTH * (x * Math.cos(rotation) + z * Math.sin(rotation)), 0, PLINTH * (z * Math.cos(rotation) - x * Math.sin(rotation)),
])

/** The four dreams that stand behind the board and to its right, which a wide window has the room to show. Measured at the height of an ordinary dream. */
const DREAMS_BEYOND = DREAM_PLOTS.slice(1, 5).flatMap((plot) => plinth(plot).map(([x, , z]): Vec3 => [plot.position[0] + x, 1.5, plot.position[2] + z]))

const around = (reach: number): Vec3[] => [[-reach, 0, reach], [reach, 0, reach], [-reach, 0, -reach], [reach, 0, -reach]]

/** Wide windows take in the house, the dreams beyond it and the horizon; tall ones look down on the terrace so it fills their width. */
export function defaultView(width: number, height: number, insets: Insets): View {
  const aspect = (width - insets.left - insets.right) / Math.max(1, height - insets.top - insets.bottom)
  const tall = height > width ? 1 : Math.min(1, Math.max(0, (1.35 - aspect) / 0.6))
  return {
    azimuth: (-24 + 13 * tall) * RAD,
    elevation: (20.5 + 33 * tall) * RAD,
    centre: [0, 0, 0],
    nearest: 12,
    points: tall > 0.5 ? TERRACE : [...TERRACE, ...HOUSE_ROOF, ...(tall === 0 ? DREAMS_BEYOND : [])],
    sink: 0.8 * (1 - tall),
  }
}

/** Too little of the window is left to show the whole terrace at a useful size. A gift changes spaces all round it, so that is shown whole for longer. */
export function cramped(width: number, height: number, insets: Insets, giving = false) {
  const { across, down } = giving ? GIFT_PX : CRAMPED_PX
  return width - insets.left - insets.right < across || height - insets.top - insets.bottom < down
}

/** Only what stands around the space in play. */
export const closeView = (view: View, centre: Vec3): View => ({ ...view, centre, points: around(CLOSE_REACH), nearest: 6 })

/** A closer look at whichever dream stands on a plot, from the plot's best side. */
export function dreamView(plot: Plot): View {
  return {
    azimuth: plot.azimuth,
    elevation: 14 * RAD,
    centre: plot.position,
    nearest: 5,
    points: [...plinth(plot), [0, DREAM_HEIGHT, 0]],
    sink: 0.25,
  }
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

export const viewOf = ({ dreamId, plot }: Viewing): View => (dreamId === AT_SEA ? aqualotView() : dreamView(DREAM_PLOTS[plot]))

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
