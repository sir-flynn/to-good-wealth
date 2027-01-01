import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { arc } from '../../kit/building/Kit'

// A small city park in Glasgow, on ground where a brick goods shed stood. u is to the right of whoever comes in by the gate, and v is towards
// the gate. The park is 95 metres by 130. What stood there is known; the park, its gate and its bandstand are ours.

/** Degrees its axes are turned from the map: from the gate one looks at 21 degrees, a little east of north. */
export const TURN = -21
export const [WEST, EAST, NORTH, SOUTH] = [-47.5, 47.5, -65, 63.5]
/** The gate: half its opening, the side of a pier, and the height of the piers and of the iron arch. */
export const GATE = { half: 2.8, pier: 1.3, high: 4.8, crown: 6.6, line: SOUTH }
export const KERB = 0.5
export const RAILS = 2.3

/** The bandstand: its middle, the distance from it to a side of its floor, and heights from the ground. */
export const BAND = { at: [10, 5] as Spot, floor: 1.1, side: 4.15, eaves: 5.4, top: 9.2, round: 12 }
/** The swings: their middle, and how they are turned. */
export const SWING = { at: [-18.6, 31.5] as Spot, turn: 0.72, half: 3.7, high: 4.2, sand: 4.6 }

/** The old wall: the line of its front, seven bays of six metres, and its openings. */
export const WALL = {
  line: -60.6, thick: 0.75, west: -21, bay: 6, bays: 7, wide: 3.4, low: [1.6, 5] as const, high: [6, 8.8] as const, band: 5.2,
}

/** Paths, as the line of their middle and how wide they are. */
const RIM = (turn: number): Spot => arc(BAND.at, BAND.round - 0.6, turn, turn, 1)[0]
const bend = ([au, av]: Spot, [bu, bv]: Spot, [cu, cv]: Spot, [du, dv]: Spot, steps = 20): Spot[] => Array.from({ length: steps + 1 }, (_, i): Spot => {
  const [t, s] = [i / steps, 1 - i / steps]
  const [a, b, c, d] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
  return [au * a + bu * b + cu * c + du * d, av * a + bv * b + cv * c + dv * d]
})
export const PATHS: readonly { line: Spot[]; wide: number }[] = [
  { wide: 5, line: bend([0, SOUTH], [-0.4, 48], [1.2, 32], RIM(-0.3)) },
  { wide: 3, line: bend([0.2, 50.5], [-4, 47], [-10, 46], [-18, 40]) },
  { wide: 3, line: bend([-18, 40], [-34, 38], [-38, 14], [-31, -12]) },
  { wide: 3, line: bend([-31, -12], [-26, -34], [-10, -44], [8.5, -38]) },
  { wide: 3, line: bend([8.5, -38], [9.5, -28], [10, -14], RIM(3.1)) },
  { wide: 3, line: bend(RIM(1.25), [30, 5], [37, 3], [43, -4]) },
  { wide: 3, line: bend([43, -4], [41, -25], [28, -42], [8.5, -38]) },
]
/** Whether a spot lies within so many metres of a path, or on the gravel round the bandstand or the sand under the swings. */
export function trodden(u: number, v: number, by = 0): boolean {
  if (Math.hypot(u - BAND.at[0], v - BAND.at[1]) < BAND.round + by || Math.hypot(u - SWING.at[0], v - SWING.at[1]) < SWING.sand + by) return true
  return PATHS.some(({ line, wide }) => line.some((b, i) => i > 0 && apart(line[i - 1], b, u, v) < wide / 2 + by))
}
export function apart([au, av]: Spot, [bu, bv]: Spot, u: number, v: number) {
  const [du, dv] = [bu - au, bv - av]
  const t = Math.min(1, Math.max(0, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv || 1)))
  return Math.hypot(u - au - du * t, v - av - dv * t)
}
/** The two round beds inside the gate. */
export const BEDS: readonly Spot[] = [[-7.4, 56.6], [7.6, 56.4]]

/** The street before the gate, and the railway on its bank in the east: the middle of four tracks, as an arc. */
export const STREET = { near: 67.5, far: 76.5, west: -150, east: 62 }
export const RAILWAY = { level: 2.2, half: 8.6, line: arc([560, 30], 480, -2.02, -1.2, 40).map(([u, v]): Spot => [u, v]) }

/** So far away, at so many degrees of the compass from the middle of the park. */
export function seen(metres: number, compass: number): Spot {
  const a = (compass + TURN) * Math.PI / 180
  return [Math.sin(a) * metres, -Math.cos(a) * metres]
}

export const INK = {
  red: '#9c7a64', blond: '#b6a486', brick: '#7b5141', soot: '#5f3a34', gravel: '#a89b80', lawn: '#607f45', iron: '#22282b', rust: '#6d4532',
  copper: '#7aa694', cream: '#ddd3b6', brass: '#c39a4e', oak: '#8a6a48', granite: '#8d8b88',
}
export const tint = (r: number, g: number, b: number) => new Color(r, g, b)
