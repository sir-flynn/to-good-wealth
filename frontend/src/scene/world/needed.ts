import type { GameState } from '../../net/protocol'

/** Once the server is about to move for somebody, they have no time to come home from a place at leisure. */
const LITTLE_TIME_MS = 25_000

/** Whether the rest of the table is held up by this player, or soon will be moved on without them. On their own turn, with time in hand, they may look round. */
export function isNeeded(state: Pick<GameState, 'phase' | 'turnId' | 'waiting' | 'deadline'> | null, myId: string | null, now: number): boolean {
  if (!state || !myId) return false
  const { phase, turnId, waiting, deadline } = state
  const mustAnswer = phase === 'card' && waiting.includes(myId)
  const mustMove = mustAnswer || ((phase === 'roll' || phase === 'choose') && turnId === myId)
  if (mustAnswer && turnId !== myId) return true
  return mustMove && deadline > 0 && deadline - now < LITTLE_TIME_MS
}
