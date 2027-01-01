import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { NORTH_HILL, SEABED, SOUTH_ROW, SOUTH_SHORE, SQUARE, UNDER } from './measures'

// The lie of the land about the harbour, which only the worker and the studio ask for.

/** Four round hills make the southern arm. */
const SOUTH_HILLS = [SOUTH_SHORE, { at: [80, 165], r: 97 }, { at: [205, 95], r: 92 }, { at: [305, 35], r: 62 }] as const

const inside = ({ at: [a, b], r }: { at: Spot; r: number }, u: number, v: number) => r - Math.hypot(u - a, v - b)
/** How far inland of the southern shore a spot lies; less than nought is water. The arm ends at the open sea. */
export const inSouth = (u: number, v: number) => Math.max(
  Math.min((v - SOUTH_ROW.from[1] - (u - SOUTH_ROW.from[0])) / Math.SQRT2 + SOUTH_ROW.deep, 245 - 0.55 * u - v),
  ...SOUTH_HILLS.map((hill) => inside(hill, u, v)),
)
export const inNorth = (u: number, v: number) => Math.max(inside(NORTH_HILL, u, v), inside({ at: [-260, -620], r: 480 }, u, v))
/** The valley behind the square. */
const inWest = (u: number, v: number) => Math.min(SQUARE.east - u, 245 - 0.55 * u - v)
/** Metres inland of the nearest shore. */
export const inland = (u: number, v: number) => Math.max(inNorth(u, v), inSouth(u, v), inWest(u, v))

/** A slope that grows gentler towards its top. */
const climb = (d: number, slope: number, top: number) => (d > 0 ? top * Math.tanh(slope * d / top) : 0)
export const CHURCH = { at: [-161, -119] as Spot, y: 19, turn: -14 } as const
export const CASTLE: Spot = [217, 77]
export const YELLOW: Spot = [51, 163]

/** The height of the land as we shape it: level along the quays, and steep behind the houses. */
export function landAt(u: number, v: number): number {
  const d = inland(u, v)
  if (d < 3.5) return SEABED
  const north = climb(inNorth(u, v) - 21, 0.8, 150)
  const ridge = 38 + 46 * smooth(20, -120, u) + 60 * smooth(-120, -420, u) + 13 * smooth(110, 205, u) - 26 * smooth(250, 360, u)
  const south = climb(inSouth(u, v) - (u < 34 ? 14 : 3), 0.86, ridge)
  const west = 2.4 * smooth(4, 40, SQUARE.east - u) + climb(SQUARE.west - 16 - u, 0.11, 200)
  let y = Math.max(UNDER, north, south, u < SQUARE.east ? west - 0.7 : 0)
  if (y > 6) y += Math.sin(u / 17 + v / 29) * 0.9 + Math.sin(u / 7.3 - v / 11) * 0.4
  // what is level on the slopes: the church and the castle
  for (const [[a, b], r, level] of [[[CHURCH.at[0] + 2, CHURCH.at[1] + 6], 27, CHURCH.y - 0.6], [CASTLE, 15, 50], [YELLOW, 11, 36]] as const) y = level + (y - level) * smooth(r, r * 1.7, Math.hypot(u - a, v - b))
  return y
}
