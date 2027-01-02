import { useEffect } from 'react'
import { dreamHere } from '../../net/dreamHere'
import type { Card, GameState } from '../../net/protocol'
import { showDream } from '../../scene/store'

/** While a dream's card is up, or one that somebody's dream has brought, the camera looks at that dream, unless this player has asked to see something else. */
export function useDreamInView(card: Card | null, state: GameState) {
  const dreamId = card?.kind === 'dream' ? dreamHere(state) : card?.kind === 'favour' ? state.players.find(({ id }) => id === state.turnId)?.dreamId ?? null : null
  useEffect(() => {
    if (dreamId) return showDream(dreamId)
  }, [dreamId])
}
