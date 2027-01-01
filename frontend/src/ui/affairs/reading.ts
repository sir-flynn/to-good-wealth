import type { Card, GameState, Player } from '../../net/protocol'
import { isPersonal } from '../logic/cardMoney'
import { cardMoves } from '../logic/cardMoves'

/** Who reads a card, and what it asks of this player. */
export function readingOf(card: Card, state: GameState, me: Player) {
  const theirs = state.turnId === me.id ? undefined : state.players.find(({ id }) => id === state.turnId)
  const watching = theirs?.name
  return { theirs, watching, moves: cardMoves(card, state, me), tale: watching && isPersonal(card) ? `${watching} was told: “${card.body}”` : card.body }
}
