import type { Card } from '../../net/protocol'

const OPTIONAL = new Set(['property', 'business', 'splurge', 'visit', 'giving', 'venture', 'dream', 'company', 'approach', 'residency', 'meeting'])

/** Cards with a yes or no price. A venture somebody else owns is a compulsory stay, not an offer. */
export const isOffer = (card: Card) => OPTIONAL.has(card.kind) && !card.ownerId

export const isDeal = (card: Card) => card.kind === 'property' || card.kind === 'business'

/** What an opportunity turns up. Its player saw anything the roll forced on them while choosing the deal. */
export const isBought = (card: Card) => isDeal(card) || card.kind === 'shares'

/** Cash needed to say yes. */
export const acceptCost = (card: Card) => card.cost ?? 0
