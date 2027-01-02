import type { Card, CardKind, GameState } from '../../net/protocol'
import { isDeal } from './cardMoney'

/** What a card looks like on the table. Each form has a file of its own in ui/table/forms. */
export type CardForm =
  | 'property' | 'shares' | 'sale'
  | 'stranger' | 'story' | 'craze' | 'casino' | 'meeting' | 'last' | 'caller'
  | 'bill' | 'letter' | 'payday' | 'report'
  | 'dream' | 'stay' | 'outing' | 'giving' | 'backing'

const BY_KIND: Record<CardKind, CardForm> = {
  property: 'property', business: 'property', venture: 'property', company: 'property',
  shares: 'shares', market: 'sale',
  approach: 'stranger', meeting: 'meeting', casino: 'casino', last: 'last', caller: 'caller', craze: 'craze',
  publicity: 'story', problem: 'story', tax: 'story', hobby: 'story', favour: 'story', row: 'story', repair: 'story', car: 'story',
  bill: 'bill', baby: 'bill', redundancy: 'bill', payday: 'payday', letter: 'letter', sealed: 'letter',
  dream: 'dream', residency: 'stay', splurge: 'outing', visit: 'outing', giving: 'giving', backing: 'backing',
}

/** What happens to somebody's business is a question only when it could grow or be floated. */
const ASKS = new Set<Card['effect']>(['grow', 'float'])

/** What a bill came to for somebody it left with nothing matters more than the bill. */
const brokeThem = (card: Card, { lastRoll, turnId }: Pick<GameState, 'lastRoll' | 'turnId'>) =>
  (BY_KIND[card.kind] === 'bill' || card.kind === 'payday') && lastRoll?.playerId === turnId && Boolean(lastRoll.freshStart)

/** The form of a card. It stays the same for as long as the card is on the table, whatever is answered. */
export function formOf(card: Card, state: Pick<GameState, 'lastRoll' | 'turnId'>): CardForm {
  if (card.from) return 'letter' // whoever it is really from
  if (card.row) return 'story'
  if (card.craze) return 'craze'
  if (brokeThem(card, state)) return 'report'
  if (card.approach && !isDeal(card)) return 'stranger'
  if (card.publicity && card.kind !== 'letter') return 'story'
  if (card.kind === 'company' && !ASKS.has(card.effect)) return 'bill'
  if (card.kind === 'venture' && card.ownerId) return 'bill' // a stay that somebody else is paid for
  return BY_KIND[card.kind]
}
