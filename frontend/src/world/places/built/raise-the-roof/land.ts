import type { Point, Spot } from '../../kit/building/Faces'
import { ARM, FLOOR, PIT, plane, REACH, TO_SUN, TRENCH, trenchHalf } from './measures'
import { clamp, mix, noise, rough, smooth } from '../../kit/noise'

// The lie of the rock and of the land about it, for the worker. Everything here is counted from the roof of the church.

/** The bare rock: a tilted sheet, smooth as a whale, with low humps and hollows. */
export const rockAt = (u: number, v: number) => plane(u, v) + rough(u / 9, 3, v / 9, 3) * 1.1 * smooth(11, 17, Math.max(Math.abs(u), Math.abs(v))) + rough(u / 2.4, 7, v / 2.4, 2) * 0.16

/** How far out the bare rock reaches before the grass begins. */
export const rockReach = (u: number, v: number) => {
  const far = Math.hypot(u, v) || 1
  const west = Math.max(0, (-0.84 * u + 0.54 * v) / far) ** 2
  return Math.max(30 + (noise(u / far * 2.1 + 5, 1, v / far * 2.1 + 5) - 0.5) * 15, 37 * west)
}
/** How much of the trench is left at a spot: metres to its middle, and how far along it from its open end, 0 to 1. */
export function byTrench(u: number, v: number): { apart: number; along: number; middle: Spot } {
  let [least, at, run] = [Infinity, 0, 0]
  let middle: Spot = TRENCH[0]
  lengths.forEach((long, i) => {
    const [[a, b], [c, d]] = [TRENCH[i], TRENCH[i + 1]]
    const t = clamp(((u - a) * (c - a) + (v - b) * (d - b)) / long ** 2)
    const apart = Math.hypot(u - a - (c - a) * t, v - b - (d - b) * t)
    if (apart < least) {
      [least, at] = [apart, (run + long * t) / whole]
      middle = [a + (c - a) * t, b + (d - b) * t]
    }
    run += long
  })
  return { apart: least, along: at, middle }
}
const lengths = TRENCH.slice(1).map(([a, b], i) => Math.hypot(a - TRENCH[i][0], b - TRENCH[i][1]))
const whole = lengths.reduce((sum, each) => sum + each, 0)
function lineAt(t: number): Spot {
  let left = clamp(t) * whole
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const k = left / lengths[i]
      return [mix(TRENCH[i][0], TRENCH[i + 1][0], k), mix(TRENCH[i][1], TRENCH[i + 1][1], k)]
    }
    left -= lengths[i]
  }
  return TRENCH[0]
}
/** A spot so far along the trench, 0 to 1, with the way to the right of whoever comes down it. */
export function onTrench(t: number): { at: Spot; side: Spot } {
  const [a, b] = [lineAt(t - 0.03), lineAt(t + 0.03)]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  return { at: lineAt(t), side: [-(b[1] - a[1]) / long, (b[0] - a[0]) / long] }
}
/** Where its left wall, -1, and its right one, 1, come out into the pit: how far along that is, and where on the pit's western side. */
export const GAP = ([-1, 1] as const).map((way) => {
  const at = (t: number): Spot => {
    const { at: [u, v], side: [a, b] } = onTrench(t)
    return [u + a * way * trenchHalf(t), v + b * way * trenchHalf(t)]
  }
  let [low, high] = [0.5, 1]
  for (let i = 0; i < 30; i++) {
    const half = (low + high) / 2
    if (at(half)[0] < -PIT) low = half
    else high = half
  }
  return { along: low, v: at(low)[1] }
})
const BEGINS = plane(...TRENCH[0]) - 0.1
/** The floor of the trench: worn steps down from the open rock to the floor of the pit. */
export const trenchFloor = (along: number) => mix(BEGINS, FLOOR, clamp(along / GAP[0].along) ** 0.9)
/** Whether a spot is trodden, 0 to 1: about the pit, and by the ways that lead to it. */
export function trodden(u: number, v: number): number {
  const square = (Math.abs(u) ** 6 + Math.abs(v) ** 6) ** (1 / 6)
  const { middle: [a, b] } = byTrench(u, v)
  const from = TRENCH[0]
  const out = Math.hypot(a - from[0], b - from[1]) < 0.3 ? Math.abs((u - from[0]) * 0.93 + (v - from[1]) * 0.36) : 99
  const west = u < -11 ? Math.abs(v + 1.5 + Math.sin(u / 5) * 1.6) : 99
  const east = u > 13 ? Math.abs(v - 0.3 + Math.sin(u / 6) * 0.7) : 99
  const wander = (noise(u / 2.1, 6, v / 2.1) - 0.5) * 1.6
  return Math.max(smooth(1.3, 0.2, Math.abs(square - 13.4) + wander), smooth(1.5, 0.3, out + wander), smooth(1.4, 0.3, west + wander), smooth(1.5, 0.4, east + wander)) * (0.55 + 0.45 * noise(u / 1.3, 2, v / 1.3))
}

const OVER = 0.35
/** The land under the rock and round it, where the church's roof is at nought and `given` is what the survey says. */
export function landAt(u: number, v: number, given: number): number {
  const square = Math.max(Math.abs(u), Math.abs(v))
  if (square < PIT + 3.4) return FLOOR - 0.6
  const { apart, along } = byTrench(u, v)
  const open = mix(rockAt(u, v) - OVER, given, smooth(36, 78, Math.hypot(u, v)))
  // the ground is a point every two metres here, so that it has to go down well to the side of the trench
  return apart < trenchHalf(along) + 4.4 ? Math.min(open, trenchFloor(along) - 1.2) : open
}

const inCross = (u: number, v: number) => (Math.abs(u) < REACH && Math.abs(v) < ARM) || (Math.abs(v) < REACH && Math.abs(u) < ARM)
/** What stands up from the floor of the pit at a spot. */
const solidAt = (u: number, v: number) => (Math.max(Math.abs(u), Math.abs(v)) > PIT ? plane(u, v) : inCross(u, v) ? 0 : FLOOR)
/** Whether the sun gets to a spot, for the level that draws no shadows. */
export function sunny([u, y, v]: Point): number {
  const [du, dy, dv] = TO_SUN
  for (let far = 0.35; far < 20; far += 0.35) if (solidAt(u + du * far, v + dv * far) > y + dy * far + 0.05) return 0
  return 1
}
/** How much of the sky is seen from a spot in the pit: the deeper, and the nearer to a wall, the less. */
export function skyAt(u: number, y: number, v: number): number {
  const square = Math.max(Math.abs(u), Math.abs(v))
  if (square > PIT + 0.4) return 1
  const edge = plane(u / (square || 1) * PIT, v / (square || 1) * PIT)
  const deep = clamp((edge - y) / 11)
  const foot = 1 - 0.3 * smooth(1.6, 0, y - FLOOR) * smooth(2.2, 0.2, Math.min(Math.abs(square - PIT), 3))
  return mix(1, 0.5, deep ** 0.8) * foot
}
