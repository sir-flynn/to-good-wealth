import { useEffect } from 'react'
import { dreamHere } from '../../net/dreamHere'
import type { Card, GameState } from '../../net/protocol'
import { view } from '../../scene/store'

/** While a dream's card is up, the camera looks at that dream. */
export function useDreamInView(card: Card | null, state: GameState) {
  const dreamId = card?.kind === 'dream' ? dreamHere(state) : null
  useEffect(() => {
    if (!dreamId) return
    view(dreamId)
    return () => view(null)
  }, [dreamId])
}
