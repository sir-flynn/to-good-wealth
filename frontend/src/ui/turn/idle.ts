import type { GameState, Player } from '../../net/protocol'
import { cardMoves } from '../logic/cardMoves'

/** What the server does for somebody who lets their time run out, which is what the last of the answers would have done. */
export function idleWords(state: GameState, me: Player): string {
  if (state.phase === 'roll') return 'Say nothing, and the dice are rolled.'
  if (state.phase === 'choose') return 'Say nothing, and it is a small deal.'
  const { card } = state
  if (!card) return ''
  const { accept, sells } = cardMoves(card, state, me)
  if (card.casino && accept) return 'Say nothing, and you walk away.'
  if (card.kind === 'last') return 'Say nothing, and it is kept running.'
  if (accept === 'answer') return 'Say nothing, and the game goes on.'
  if (accept) return 'Say nothing, and it is left.'
  return sells.length > 0 ? 'Say nothing, and you keep what you have.' : 'Then the game goes on.'
}
