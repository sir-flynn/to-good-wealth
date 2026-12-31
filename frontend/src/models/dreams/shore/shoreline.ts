import { signedNoise } from '../../sculpt/noise'
import type { SculptureId } from '../load/loadDream'

/** Where the shore begins, just inside the edge of the model's own ground. */
export const SHORE_FROM = 1.405

export const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Every dream's shore wanders in a way of its own. */
export const seedOf = (id: SculptureId) => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)

/** Which way a turn points, how far off the edge of the plinth is there, and how much of a corner it is, from 0 to 1. */
export function edgeAt(turn: number) {
  const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
  const flat = Math.max(Math.abs(dx), Math.abs(dz))
  return { dx, dz, from: SHORE_FROM / flat, corner: smooth(0.98, 0.72, flat) }
}

/** How far the land runs out from the plinth. The sides swell and the corners are drawn in, so that the square inside is lost. */
export function reachAt(turn: number, seed: number): number {
  const { dx, dz, corner } = edgeAt(turn)
  const wander = signedNoise(dx * 2.3 + seed, dz * 2.3) * 0.16 + signedNoise(dx * 7 + seed, dz * 7) * 0.06
  return 0.74 - 0.38 * corner + wander * (1 - 0.7 * corner)
}
