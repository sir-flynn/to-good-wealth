import type { Card, Holding, Player } from '../../net/protocol'

/** Whatever a buyer or the day's price is for. */
function wanted(card: Card, player: Player): Holding[] {
  // A buyer in The Good Life wants one particular thing, and cards from The Grind ask nobody out there.
  if (card.kind === 'market' && card.holdingId) return player.holdings.filter(({ id }) => id === card.holdingId)
  if (player.ring !== 'inner') return []
  if (card.kind === 'shares') return player.holdings.filter((h) => h.kind === 'shares' && h.class === card.class)
  if (card.kind === 'market') return player.holdings.filter((h) => h.kind !== 'shares' && h.class === card.class)
  return []
}

/** Holdings the player may sell against this card. What they began with has to wait. */
export const sellable = (card: Card, player: Player): Holding[] => wanted(card, player).filter(({ tied }) => !tied)

/** Whether the buyer wants something that the player may not sell yet. */
export const wantsTied = (card: Card, player: Player): boolean => wanted(card, player).some(({ tied }) => tied)

/** What the player receives, after the mortgage is cleared and, in The Good Life, after tax. */
export function offerValue(card: Card, holding: Holding, qty = holding.qty): number {
  if (card.sale) return card.sale.net
  if (card.kind === 'shares') return (card.price ?? 0) * qty
  const offer = Math.floor(((holding.worth || holding.price) * (card.mult ?? 100)) / 100)
  return Math.max(0, offer - holding.mortgage)
}

/** Gain or loss against the purchase price. */
export const shareProfit = (card: Card, holding: Holding, qty: number) => ((card.price ?? 0) - holding.price) * qty
