import type { Card, GameState, Player, Ring } from '../../net/protocol'
import { type CardForm, formOf } from './formOf'

/** What lies at the front edge of the table. Each has a face in ui/table/faces, and news of its own in ui/logic/slips. */
export type ThingName = 'dream' | 'book' | 'keys' | 'passport' | 'shares' | 'plate'

/** How a thing lies: whole, slid down to its top while a card is out, or gone. */
export type Lying = 'up' | 'low' | 'away'

/** In The Grind the dream stands last, since leaving comes first. In The Good Life the keys are inside the book, and a name has a plate. */
const ORDER: Record<Ring, readonly ThingName[]> = {
  inner: ['book', 'keys', 'passport', 'shares', 'dream'],
  outer: ['dream', 'book', 'passport', 'shares', 'plate'],
}

/** A player's things from left to right. The order never changes. */
export const thingsOf = ({ ring }: Pick<Player, 'ring'>): readonly ThingName[] => ORDER[ring]

const BY_FORM: Record<CardForm, ThingName> = {
  property: 'keys', sale: 'keys', last: 'keys',
  shares: 'shares',
  stranger: 'book', casino: 'book', meeting: 'book', caller: 'book', bill: 'book', letter: 'book', payday: 'book', report: 'book', backing: 'book',
  story: 'plate', craze: 'plate', giving: 'plate',
  dream: 'dream', outing: 'passport', stay: 'passport',
}

/** What the card is about by what it carries, where its form does not say. */
function about(card: Card, form: CardForm): ThingName {
  if (card.repair || card.row?.step === 'notice') return 'keys'
  if (card.car || card.hobby || card.row || card.tax) return 'book'
  if (card.favour) return 'dream'
  if (form === 'letter' && card.kind === 'letter') return 'plate' // from somebody who counts on them, and not the Ministry
  return BY_FORM[form]
}

/** The thing that a card is about, which stays up with the book beside it. Where this player does not have it, another says the same. */
export function touchedBy(card: Card, state: Pick<GameState, 'lastRoll' | 'turnId'>, me: Pick<Player, 'ring'>): ThingName {
  const thing = about(card, formOf(card, state))
  if (thing === 'keys' && me.ring === 'outer') return 'book' // where they are
  if (thing === 'plate' && me.ring === 'inner') return card.kind === 'giving' ? 'passport' : 'keys'
  return thing
}

/** How each thing lies while a card is out: the book and what the card is about stay up. */
export const lyingFor = (me: Pick<Player, 'ring'>, touched: ThingName | null): { name: ThingName; lies: Lying }[] =>
  thingsOf(me).map((name) => ({ name, lies: touched === null || name === 'book' || name === touched ? 'up' : 'low' }))
