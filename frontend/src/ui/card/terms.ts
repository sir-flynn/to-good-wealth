import type { Card, Player } from '../../net/protocol'
import { cashNeeded, isDeal, monthlyGain } from '../logic/cardMoney'
import { withSnag } from '../logic/takenCopy'

export interface Terms { /** To pay now, or paid. */ cost: number; monthly: number; price: number; mortgage: number; worth: number }

/** The figures of something for sale. Once it is bought the truth takes the place of what was said, for its owner. */
export function termsOf(card: Card, me: Player, mine: boolean): Terms {
  const real = mine ? withSnag(card, me) : undefined
  const { price = 0, mortgage = 0, cashflow = 0 } = card
  return { cost: cashNeeded(card), monthly: real?.cashflow ?? (isDeal(card) ? monthlyGain(card, me) : cashflow), price, mortgage, worth: isDeal(card) ? real?.worth ?? card.worth ?? price : 0 }
}
