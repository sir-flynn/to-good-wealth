import type { Card, CardKind } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'

const cameIn = (amount: number) => `Your payday: ${money(amount)} came in.`

const MEANING: Partial<Record<CardKind, (amount: number) => string>> = {
  payday: (amount) => (amount < 0 ? `${money(-amount)} went out.` : `${money(amount)} came in.`),
  residency: cameIn, meeting: cameIn, splurge: cameIn, // where one comes in place of the payday's own card
  baby: (amount) => `Your expenses go up by ${money(-amount)} a month.`,
}

interface Props { card: Card }

/** What a card has just changed without being asked. */
export function MonthlyLine({ card }: Props) {
  const describe = MEANING[card.kind]
  if (!describe || !card.cashflow) return null
  return <p className={text.note}>{describe(card.cashflow)}</p>
}
