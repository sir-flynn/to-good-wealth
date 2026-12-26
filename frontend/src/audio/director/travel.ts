import { DICE_MS, walkMs } from '../../scene/timing'
import type { GameState, Roll } from '../../net/protocol'
import { find, type Change, type Motion } from './cue'

export interface Step { space: number; at: number }

export interface Travel {
  roll: Roll
  motion: Motion
  steps: Step[] // spaces entered, the last being where it stops
  leaveAt: number
  arriveAt: number
}

/** Follows the board's own timings: the dice settle, then the piece sets off. */
export function travelOf({ before, after, motionOf, calm }: Change): Travel | null {
  const roll = after.lastRoll
  if (!roll || roll.seq === before.lastRoll?.seq) return null
  const player = find(after, roll.playerId)
  const motion = player ? motionOf(player.piece) : 'drive'
  const size = ring(after, roll).length
  const count = size ? (roll.to - roll.from + size) % size : 0
  const leaveAt = calm ? 0 : DICE_MS
  const duration = calm ? 0 : walkMs(count)
  const steps = Array.from({ length: count }, (_, i) => ({
    space: (roll.from + i + 1) % size,
    at: leaveAt + duration * (motion === 'hop' ? (i + 1) / count : crossing((i + 0.5) / count)),
  }))
  return { roll, motion, steps, leaveAt, arriveAt: leaveAt + duration }
}

export const ring = (state: GameState, roll: Roll) => (roll.ring === 'inner' ? state.inner : state.outer)

/** The time, 0 to 1, at which an eased journey has covered this share of its length. */
function crossing(share: number): number {
  let [low, high] = [0, 1]
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2
    if (t * 0.4 + t * t * (3 - 2 * t) * 0.6 < share) low = t
    else high = t
  }
  return (low + high) / 2
}
