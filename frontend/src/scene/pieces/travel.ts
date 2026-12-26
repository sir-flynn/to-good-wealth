import type { Ring } from '../../net/protocol'
import { RINGS, tileOf } from '../layout'
import type { Spot } from '../spaces'
import { CROSS_MS, stepsBetween, walkMs } from '../timing'

export type Motion = 'drive' | 'glide' | 'fly' | 'hop'
export type Leg =
  | { kind: 'walk'; ring: Ring; from: number; steps: number }
  | { kind: 'cross'; from: Spot; to: Spot }

export interface Pose { x: number; y: number; z: number; yaw: number; pitch: number }

const CORNER = 0.3
const HEIGHT: Record<Motion, number> = { drive: 0, glide: 0.03, fly: 0.62, hop: 0.24 }

const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/** The way from one space to another. Going back to the start of a new game is not a journey, so it is empty. */
export function planRoute(from: Spot, to: Spot): Leg[] {
  if (from.ring === to.ring) {
    const steps = stepsBetween(to.ring, from.pos, to.pos)
    return steps ? [{ kind: 'walk', ring: to.ring, from: from.pos, steps }] : []
  }
  if (to.ring === 'inner') return []
  const start: Spot = { ring: 'outer', pos: 0 }
  return [{ kind: 'cross', from, to: start }, ...planRoute(start, to)]
}

export const legDuration = (leg: Leg) => (leg.kind === 'cross' ? CROSS_MS : walkMs(leg.steps))

function centreLine(ring: Ring, s: number): [number, number] {
  const i = Math.floor(s)
  const f = s - i
  const a = tileOf(ring, i).position
  const b = tileOf(ring, i + 1).position
  return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]
}

/** A point on the path with softened corners. Whole numbers are the middles of spaces. */
export function pathPose(ring: Ring, s: number): Pose {
  const [ax, az] = centreLine(ring, s - CORNER)
  const [bx, bz] = centreLine(ring, s + CORNER)
  return { x: (ax + bx) / 2, y: RINGS[ring].top, z: (az + bz) / 2, yaw: Math.atan2(bx - ax, bz - az), pitch: 0 }
}

export function turnTowards(from: number, to: number, t: number): number {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + d * t
}

function lift(motion: Motion, s: number, steps: number): { y: number; pitch: number } {
  const height = HEIGHT[motion]
  if (motion === 'hop') return { y: Math.abs(Math.sin(Math.PI * s)) * height, pitch: 0 }
  if (motion === 'glide') return { y: Math.sin(Math.PI * s) ** 2 * height, pitch: Math.sin(2 * Math.PI * s) * 0.05 }
  if (motion === 'drive') return { y: 0, pitch: 0 }
  const up = clamp01(s)
  const down = clamp01(steps - s)
  return { y: smooth(Math.min(up, down)) * height, pitch: (up * (1 - up) - down * (1 - down)) * -0.9 }
}

/** Where a piece is at fraction t of a leg. */
export function legPose(leg: Leg, t: number, motion: Motion): Pose {
  if (leg.kind === 'cross') {
    const a = pathPose(leg.from.ring, leg.from.pos)
    const b = pathPose(leg.to.ring, leg.to.pos)
    const k = smooth(clamp01(t))
    return {
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k + Math.sin(Math.PI * k) * 1.5,
      z: a.z + (b.z - a.z) * k,
      yaw: turnTowards(a.yaw, b.yaw, k),
      pitch: -Math.cos(Math.PI * k) * Math.sin(Math.PI * k) * 0.5,
    }
  }
  const u = clamp01(t)
  let s = leg.steps * (u * 0.4 + smooth(u) * 0.6)
  if (motion === 'hop') {
    const whole = Math.floor(u * leg.steps)
    s = Math.min(leg.steps, whole + smooth(u * leg.steps - whole))
  }
  const pose = pathPose(leg.ring, leg.from + s)
  const { y, pitch } = lift(motion, s, leg.steps)
  return { ...pose, y: pose.y + y, pitch }
}
