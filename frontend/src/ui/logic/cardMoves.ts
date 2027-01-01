import { hasDream } from '../../net/hasDream'
import type { Card, GameState, Holding, Player } from '../../net/protocol'
import { offerCopy } from './cardCopy'
import { cashNeeded, isAffair, isOffer } from './cardMoney'
import { lost } from './haggling'
import { mendingOf } from './mending'
import { sellable } from './offers'
import { dreamOf } from './progress'

export interface CardMoves {
  /** What is on offer to this player, if anything, whether or not they can afford it. */
  accept: 'offer' | 'shares' | 'dream' | 'answer' | null
  sells: Holding[]
  /** Wording of the button that finishes with the card; null once this player has answered, or where nothing but an answer will do. */
  finish: string | null
}

export const onOwnDream = (state: GameState, me: Player) => state.outer[me.pos]?.dreamId === me.dreamId

function acceptable(card: Card, state: GameState, me: Player): CardMoves['accept'] {
  if (state.turnId !== me.id || card.taken || lost(card) || card.approach?.reveal || mendingOf(card)?.outcome || card.casino?.lesson) return null
  if (card.kind === 'shares') return 'shares'
  if (card.publicity || card.craze || isAffair(card) || card.kind === 'last') return 'answer'
  if (card.kind === 'dream') return dreamOf(state, me) && !hasDream(me) && onOwnDream(state, me) ? 'dream' : null
  return isOffer(card) ? 'offer' : null
}

/** Everything the card on the table asks of this player. */
export function cardMoves(card: Card, state: GameState, me: Player): CardMoves {
  if (!state.waiting.includes(me.id)) return { accept: null, sells: [], finish: null }
  if (card.kind === 'backing') return { accept: 'answer', sells: [], finish: null } // it has answers of its own, and to finish with it would be to say nothing
  const accept = acceptable(card, state, me)
  const bought = state.turnId === me.id && card.taken
  const sells = bought ? [] : sellable(card, me) // nobody wants to sell what they have just bought at the same price
  const finish = accept ? offerCopy(card, me).decline : sells.length > 0 ? (sells.length === 1 && card.kind === 'market' ? 'Keep it' : 'Keep them') : 'Carry on'
  return { accept, sells, finish }
}

/** Whether a price stands in front of this player, waiting for a yes or no. */
export const isDeciding = (state: GameState, me: Player) =>
  state.phase === 'card' && state.card !== null && cardMoves(state.card, state, me).accept !== null && cashNeeded(state.card) > 0
