import type { Card, CardKind } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'

const MEANING: Partial<Record<CardKind, (amount: number) => string>> = {
  payday: (amount) => (amount < 0 ? `${money(-amount)} went out.` : `${money(amount)} came in.`),
  residency: (amount) => `Your payday: ${money(amount)} came in.`,
  meeting: (amount) => `Your payday: ${money(amount)} came in.`,
  baby: (amount) => `Expenses go up by ${money(-amount)} a month.`,
}

/** What a card that needs no decision has just changed. */
export function MonthlyLine({ card }: { card: Card }) {
  const describe = MEANING[card.kind]
  if (!describe || !card.cashflow) return null
  return <p className={text.note}>{describe(card.cashflow)}</p>
}
