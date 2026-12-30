import { money } from '../../net/money'
import type { Card } from '../../net/protocol'

export interface Choice { price: number; note: string }

/** The deposit at a lower price: the discount comes off it first, down to half. Mirrors reprice in haggling.go. */
export function depositAt({ cost = 0, price: asked = 0 }: Card, price: number): number {
  const least = Math.floor(Math.floor(cost / 2) / 10) * 10
  return Math.min(price, Math.max(least, cost - (asked - price)))
}

/** The offers a player may try, each with why or how far below the asking price it is. */
export function choices(card: Card): Choice[] {
  const asked = card.price ?? 0
  return (card.offers ?? []).map((price) => {
    const why = price === card.worth ? 'what similar ones sell for' : `${Math.round((1 - price / asked) * 100)}% less`
    return { price, note: `${why}, ${money(depositAt(card, price))} to pay now` }
  })
}

/** Whether the player could pay the deposit, if only at the lowest offer they may still try. There are no loans in The Good Life, so finding out more about anything dearer is money wasted. */
export const inReach = (card: Card, cash: number) => [card.price ?? 0, ...(card.offers ?? [])].some((price) => depositAt(card, price) <= cash)

/** The seller has sold it to somebody else. */
export const lost = (card: Card) => card.haggle?.answer === 'gone'

/** What came of the offer, for anybody watching. */
export function outcome(card: Card): string | null {
  const { haggle, price = 0 } = card
  if (!haggle) return null
  switch (haggle.answer) {
    case 'yes': return `Offer accepted: ${money(price)}, down from ${money(haggle.asked)}.`
    case 'meet': return `The offer was ${money(haggle.offered)}. The seller will take ${money(price)}, down from ${money(haggle.asked)}.`
    case 'gone': return `The offer was ${money(haggle.offered)}, and the deal is gone.`
    default: return `The offer was ${money(haggle.offered)}. The price is still ${money(price)}.`
  }
}

/** An offer that went well can sound like a deal that is done. */
export const stillOpen = ({ haggle, taken }: Card) =>
  !taken && (haggle?.answer === 'yes' || haggle?.answer === 'meet') ? 'Buy it at that price, or leave it.' : null

/** Once the deal is settled, what the seller would have taken and what that made the player's choice worth. */
export function sellerHindsight(card: Card): string | null {
  const { haggle, floor, price = 0 } = card
  if (!floor) return null
  if (lost(card)) {
    const asked = haggle?.asked ?? price
    const short = money(floor - (haggle?.offered ?? 0))
    return floor >= asked
      ? 'You pushed too hard. The seller would not have taken a pound less than the asking price.'
      : `You pushed too hard. The seller would have taken ${money(floor)}, ${short} more than you offered.`
  }
  if (!card.taken) return null
  const over = price - floor
  if (over <= 0) return haggle ? 'You left nothing on the table. That was the least the seller would take.' : 'You paid the right price. The seller would not have taken a pound less.'
  return haggle
    ? `You left ${money(over)} on the table. The seller would have taken ${money(floor)}.`
    : `You did not haggle. The seller would have taken ${money(floor)}, which is ${money(over)} less.`
}

/** Read out when the seller answers, for the player who asked. */
export const sellerNews = (card: Card) =>
  card.haggle ? [card.haggle.reply, outcome(card), stillOpen(card), sellerHindsight(card)].filter(Boolean).join(' ') : ''
