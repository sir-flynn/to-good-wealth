import type { Card, GameState, Holding, Player } from '../../net/protocol'
import { offerCopy } from './cardCopy'
import { isOffer } from './cardMoney'
import { lost } from './haggling'
import { sellable } from './offers'
import { dreamGap, dreamOf } from './progress'

export interface CardMoves {
  /** What this player may say yes to, if anything. */
  accept: 'offer' | 'shares' | 'dream' | 'answer' | null
  sells: Holding[]
  /** Wording of the button that finishes with the card; null once this player has answered. */
  finish: string | null
}

export const onOwnDream = (state: GameState, me: Player) => state.outer[me.pos]?.dreamId === me.dreamId

function acceptable(card: Card, state: GameState, me: Player): CardMoves['accept'] {
  if (state.turnId !== me.id || card.taken || lost(card) || card.approach?.reveal) return null
  if (card.kind === 'shares') return 'shares'
  if (card.publicity || card.craze) return 'answer'
  if (card.kind === 'dream') {
    const dream = dreamOf(state, me)
    if (!dream || me.fame || !onOwnDream(state, me)) return null
    const gap = dreamGap(me, dream)
    return gap.cash === 0 && gap.stamps === 0 ? 'dream' : null
  }
  return isOffer(card) ? 'offer' : null
}

/** Everything the server would let this player do with the card on the table. */
export function cardMoves(card: Card, state: GameState, me: Player): CardMoves {
  if (!state.waiting.includes(me.id)) return { accept: null, sells: [], finish: null }
  const accept = acceptable(card, state, me)
  const sells = sellable(card, me)
  const bought = state.turnId === me.id && card.taken
  const finish = accept ? offerCopy(card, me).decline : sells.length > 0 && !bought ? (sells.length === 1 && card.kind === 'market' ? 'Keep it' : 'Keep them') : 'Continue'
  return { accept, sells, finish }
}
