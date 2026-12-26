import type { GameState } from '../../net/protocol'
import type { Cue } from './cue'

const HEARD_FOR = 20
const LAST = 5

/** Whether the server is waiting for this player. */
export function isHoldingUp(state: GameState, id: string | null): boolean {
  if (!id || !state.deadline) return false
  if (state.phase === 'card') return state.waiting.includes(id)
  return (state.phase === 'roll' || state.phase === 'choose') && state.turnId === id
}

export const secondsLeft = (deadline: number, now: number) => Math.max(0, Math.ceil((deadline - now) / 1000))

/** The tick for a second just reached, if it is one we sound. */
export function countdownCue(earlier: number, left: number): Cue | null {
  if (left >= earlier || left > HEARD_FOR) return null
  if (left === 0) return { id: 'timer-up', at: 0 }
  return left <= LAST ? { id: 'timer-tick-last', at: 0 } : { id: 'timer-tick', at: 0, gain: 0.6 }
}
