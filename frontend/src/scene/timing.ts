import timing from '../../../backend/internal/game/content/timing.json'
import type { Ring, Roll } from '../net/protocol'
import { ringCount } from './spaces'

/** The server reads the same file, so that it waits for the piece to arrive before a bot answers a card. */
export const DICE_MS = timing.diceMs // how long the dice tumble before the piece sets off
export const CROSS_MS = timing.crossMs // the move out to The Good Life

export const walkMs = (steps: number) => Math.min(timing.stepMs * steps, timing.walkMaxMs)

export function stepsBetween(ring: Ring, from: number, to: number): number {
  const count = ringCount(ring)
  return (to - from + count) % count
}

/** From the throw to the piece standing on its new space. */
export const rollMs = ({ ring, from, to }: Roll) => DICE_MS + walkMs(stepsBetween(ring, from, to))
