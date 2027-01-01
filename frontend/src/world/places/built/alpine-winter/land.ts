import type { Work } from '../kind'
import { ABOVE_SEA, bearingOf, COURT, EYE, GATE, PAD, PAD_LEVEL, PAD_WIDE, SPUR, SUMMIT, sunk, TALL, way } from './measures'
import { mix, smooth } from '../../kit/noise'
import { crests, noise } from './noise'
import { withRiver } from './river'

// The lie of the land under the snow: what we do to the ground of the pack, and the mountains round about, which its net is too wide for.

/** How far outside a rounded box a spot lies. */
const outside = (u: number, v: number, wide: number, deep: number, round: number) => Math.hypot(Math.max(0, Math.abs(u) - wide + round), Math.max(0, Math.abs(v) - deep + round)) - round
/** How far a spot is from a straight line, and how far along it, 0 to 1. */
export function beside([au, av]: readonly [number, number], [bu, bv]: readonly [number, number], u: number, v: number): [far: number, along: number] {
  const [p, q] = [bu - au, bv - av]
  const t = Math.min(1, Math.max(0, ((u - au) * p + (v - av) * q) / (p * p + q * q)))
  return [Math.hypot(u - au - p * t, v - av - q * t), t]
}

/** The path from the gate down to the landing place, in three straight lines. */
export const PATH = [[GATE.u, GATE.v - 1], [-3, -20], [-10.5, -28.5], [PAD[0] + 3.5, PAD[1] + 8.5]] as const
/** Metres from the middle of the path, and how far along it. */
export function onPath(u: number, v: number): [far: number, along: number] {
  let best: [number, number] = [Infinity, 0]
  for (let i = 0; i + 1 < PATH.length; i++) {
    const [far, t] = beside(PATH[i], PATH[i + 1], u, v)
    if (far < best[0]) best = [far, (i + t) / (PATH.length - 1)]
  }
  return best
}

/** Shapes the land of the pack: a shoulder that is nearly flat, the castle's knoll on it, a bench for the helicopter, and all that lies under our own snow let down. */
export function ground(u: number, v: number, y: number): number {
  const r = Math.hypot(u, v)
  const near = 1 - smooth(46, 118, r)
  let shaped = y > 0 ? y * (1 - 0.72 * near) : y * (1 - 0.3 * near)
  // from the bench a narrower spur goes down to where one looks at the helicopter from, as the true slope falls away too steeply there
  const [bench, on] = beside(PAD, way(45, 17, PAD), u, v)
  const edge = PAD_WIDE + 2.5 - 7 * on
  shaped = mix(PAD_LEVEL - SPUR * smooth(0.35, 1, on), shaped, smooth(edge, edge + 12.5, bench))
  const knoll = outside(u, v, 22.5, 15.5, 9)
  shaped = mix(COURT, shaped, smooth(0.5, 15, knoll) ** 0.85)
  const [far, along] = onPath(u, v)
  shaped = mix(mix(COURT, PAD_LEVEL, smooth(0.02, 1, along)), shaped, smooth(2, 8, far))
  return (r > 1500 ? kept(u, v, shaped) : shaped) - sunk(u, v)
}

/** Keeps the land out of the way of the Matterhorn: its foot is ours, and nothing on the way to it stands higher than it does there. */
function kept(u: number, v: number, y: number): number {
  const foot = Math.hypot(u - SUMMIT.at[0], v - SUMMIT.at[1])
  const [r, bearing] = [Math.hypot(u, v), bearingOf(u, v)]
  let low = Math.min(y, mix(2860 - ABOVE_SEA + 130 * (noise(u / 240, v / 240) - 0.5), 4000, smooth(2300, 3600, foot)))
  if (bearing > 206 && bearing < 264 && r < 7200) { // and it rises to both sides of that as a hollow does, with no edge
    const beside = Math.max(0, 222 - bearing, bearing - 246)
    low = Math.min(low, Math.max(0, r - 40) * mix(0.118, 0.142, smooth(5200, 7000, r)) * (1.06 - 0.3 * crests(u / 1500 + 5, v / 1500, 3) * (1 - smooth(5600, 6800, r))) + beside ** 1.5 * r * 0.0038)
  }
  return low
}

/** A mountain of the skyline by its summit alone: its direction, kilometres off, metres above the sea, and metres it runs to each side as a wall or a saddle. Its ridges are worked out. */
type Summit = readonly [bearing: number, far: number, high: number, broad: number]
/** South: a white ridge behind the right foot of the Matterhorn, the wide saddle, the long wall with its four humps, and the ice beyond the wood. */
const SOUTH: readonly Summit[] = [[245, 12.8, 4170, 300], [204, 9, 3450, 900], [189, 8.7, 4160, 800], [157, 11.5, 4520, 900]]
/** Over the village and its far side: a sharp white peak, a tower of rock and a regular pyramid; and behind the castle the edge of its own valley. */
const WEST: readonly Summit[] = [[288, 7, 4060, 0], [316, 7, 4220, 0], [342, 9.7, 4500, 0]]
const EAST: readonly Summit[] = [[50, 8.6, 4150, 700], [96, 5.8, 3400, 1500]]
const MOUNTAINS = [...SOUTH, ...WEST, ...EAST].map(([bearing, far, high, broad], i) => ({ at: way(bearing, far * 1000), side: way(bearing + 90, 1), top: high - ABOVE_SEA, broad, own: i * 3.7 }))

/** The height of the great mountains at a spot, or far below everything. */
function mountains(u: number, v: number): number {
  let best = -9999
  for (const { at, side, top, broad, own } of MOUNTAINS) {
    const [a, b] = [u - at[0], v - at[1]]
    const along = a * side[0] + b * side[1]
    const over = a * side[1] - b * side[0]
    const beyond = Math.max(0, Math.abs(along) - broad)
    const far = Math.hypot(beyond, over)
    if (far > 3600) continue
    // three ridges come down from every summit, and ribs between them
    const turn = Math.atan2(over, Math.sign(along) * beyond)
    const ridge = Math.abs(Math.cos(turn * 1.5 + own)) ** 3
    const ribs = crests(along / 420 + own, over / 900 + own, 3)
    // a long wall rises and falls in humps
    const humps = broad ? 110 * Math.cos(along / broad * Math.PI * 1.75) ** 2 - 110 + 70 * (noise(along / 170, own) - 0.5) : 0
    const fall = far < 700 ? far * 1.12 : 784 + (far - 700) * 0.5
    best = Math.max(best, top + humps - fall * (1.34 - 0.42 * ridge - 0.34 * ribs))
  }
  return best
}

/** How high the snow lies out there, over the true land and under our own mountains. */
export function farSnow(at: Work['at'], u: number, v: number): number {
  const r = Math.hypot(u, v)
  let y = withRiver(at, u, v, at(u, v) + sunk(u, v) + 0.5)
  if (r > 3000) y = Math.max(y, mountains(u, v))
  if (r > 1500) y += (crests(u / 700, v / 700, 3) - 0.5) * Math.min(1, (r - 1500) / 2000) * 120 * smooth(300, 900, y)
  // the Matterhorn is a model of its own, and nothing of the land comes through it or stands before it
  const foot = Math.hypot(u - SUMMIT.at[0], v - SUMMIT.at[1])
  y = Math.max(y, foot < 4200 ? 2880 - ABOVE_SEA - Math.max(0, foot - 1450) * 0.5 : y)
  return kept(u, v, y)
}

/** The top of the snow near the castle: deep and round, pressed flat on the landing place, in the court and along the path. */
export function snowAt(at: Work['at'], u: number, v: number): number {
  const y = at(u, v) + sunk(u, v)
  const pad = Math.hypot(u - PAD[0], v - PAD[1])
  const [far, along] = onPath(u, v)
  const r = Math.hypot(u, v)
  const loose = smooth(PAD_WIDE - 0.4, PAD_WIDE + 2.4, pad) * smooth(21, 24, Math.hypot(u, v * 1.45))
  let deep = 0.5 + loose * (0.34 * noise(u / 7.3, v / 7.3) + 0.5 * noise(u / 19 + 3, v / 23) + 0.12 * noise(u / 2.9, v / 2.9) - 0.1)
  // what the wind of the rotor has thrown up round the landing place, and the spade along the path
  deep += 0.46 * Math.exp(-(((pad - PAD_WIDE - 2.4) / 1.9) ** 2)) * (0.6 + 0.6 * noise(Math.atan2(u - PAD[0], v - PAD[1]) * 2, 7))
  if (along > 0.01 && pad > PAD_WIDE - 1) deep = mix(0.12, deep, smooth(1.2, 3.4, far)) + 0.34 * Math.exp(-(((far - 2.4) / 0.55) ** 2)) * (0.5 + noise(u, v))
  if (r < 40 && Math.abs(u) < 17 && v > -11 && v < 3) deep = 0.22 + 0.1 * noise(u / 1.7, v / 1.7)
  return y + deep * (1 - 0.4 * smooth(200, 330, r))
}

/** Whether a spot lies before the lens of a phone held upright. */
export function upright(u: number, v: number, wide = 0): boolean {
  const [du, dv] = [u - TALL[0], v - TALL[1]]
  const far = Math.hypot(du, dv)
  return far < 120 && Math.abs(((bearingOf(du, dv) - 231 + 540) % 360) - 180) < 17 + wide / Math.max(8, far) * 57
}

/** Nothing tall grows here: the wedge before whoever arrives, the castle and the landing place. */
export function clear(u: number, v: number, wide = 0): boolean {
  const [du, dv] = [u - EYE[0], v - EYE[1]]
  const turn = ((bearingOf(du, dv) - 228.5 + 540) % 360) - 180
  const far = Math.hypot(du, dv)
  if (far < 26 || (Math.abs(turn) < 37 + wide / Math.max(8, far) * 57 && far < 190)) return true
  if (upright(u, v, wide)) return true
  // and the line down which one looks over the castle from the edge of the wood
  const bearing = bearingOf(u, v)
  if (bearing > 112 - wide && bearing < 131 + wide && Math.hypot(u, v) < 104) return true
  return Math.hypot(u, v) < 30 || Math.hypot(u - PAD[0], v - PAD[1]) < 24
}
