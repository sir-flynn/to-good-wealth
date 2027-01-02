import type { Card, Month, Player } from '../../net/protocol'

const OPTIONAL = new Set(['property', 'business', 'splurge', 'visit', 'giving', 'venture', 'dream', 'company', 'approach', 'residency', 'meeting'])

/** Cards with a yes or no price. A venture somebody else owns is a compulsory stay, not an offer. */
export const isOffer = (card: Card) => OPTIONAL.has(card.kind) && !card.ownerId

export const isDeal = (card: Card) => card.kind === 'property' || card.kind === 'business'

/** What an opportunity turns up. Its player saw anything the roll forced on them while choosing the deal. */
export const isBought = (card: Card) => isDeal(card) || card.kind === 'shares'

/** Cash needed to say yes. */
export const acceptCost = (card: Card) => card.cost ?? 0

/** Cash needed to say yes to the least of it: one share, or the whole price of anything else. */
export const cashNeeded = (card: Card) => (card.kind === 'shares' ? card.price ?? 0 : acceptCost(card))

/** What saying yes adds to every payday in The Grind. Elsewhere the card's monthly figure means something else. */
export function monthlyGain(card: Card, me: Player): number {
  if (!isDeal(card) && card.kind !== 'company') return 0
  const vat = me.vat?.registered ? card.trade?.takes ?? 0 : 0 // anybody who has yet to register does get it, for now
  return (card.cashflow ?? 0) - vat
}

/** What a deal brings in and takes out each payday, for its player to do the sum. VAT stands with the rest for somebody registered, since it goes out. Null for what is no deal. */
export function monthOf(card: Card, me: Player): Month | null {
  if (!isDeal(card) && !card.month) return null
  const { cashflow = 0, month } = card
  const parts = month ?? { in: [{ name: 'What it brings', amount: Math.max(0, cashflow) }], out: [{ name: 'What it costs', amount: Math.max(0, -cashflow) }] } // a card that was out before the server sent them
  return me.vat?.registered && card.trade ? { ...parts, out: [...parts.out, { name: 'VAT', amount: card.trade.takes ?? 0 }] } : parts // nothing is said too, as it is a sign that there is nothing left to take it from
}

/** Cards of The Good Life with controls of their own: something to mend, and an evening at the casino. A car's trouble, a letter about tax and a contract abroad are answered the same way. */
export const isAffair = ({ repair, car, hobby, favour, tax, casino, row }: Card) => Boolean(repair || car || hobby || favour || tax || casino || row)

const PERSONAL = new Set(['bill', 'company', 'baby', 'redundancy', 'residency', 'meeting'])

/** Cards whose words are written to one player, about what is theirs. Anybody else has to be told whose 'you' it is. */
export const isPersonal = (card: Card) => PERSONAL.has(card.kind) || Boolean(card.publicity || card.craze) || isAffair(card)

/** Between its player and whoever came to see them. It is the rule of the server, `sealed` in public.go, which sends the others such a card with no more than its id and the kind `sealed`. */
export const isSealed = ({ from, vat, kind }: Pick<Card, 'from' | 'vat' | 'kind'>) => Boolean(from || vat) || kind === 'caller' || kind === 'sealed'
