import type { Card, CardKind } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'

const MEANING: Partial<Record<CardKind, (amount: number, whose: string) => string>> = {
  payday: (amount) => (amount < 0 ? `${money(-amount)} went out.` : `${money(amount)} came in.`),
  residency: (amount, whose) => `${whose} payday: ${money(amount)} came in.`,
  meeting: (amount, whose) => `${whose} payday: ${money(amount)} came in.`,
  splurge: (amount, whose) => `${whose} payday: ${money(amount)} came in.`, // where one comes in place of the payday's own card
  baby: (amount, whose) => `${whose} expenses go up by ${money(-amount)} a month.`,
}

interface Props { card: Card; /** The player it happened to, for everybody else at the table. */ watching?: string }

/** What a card has just changed without being asked. */
export function MonthlyLine({ card, watching }: Props) {
  const describe = MEANING[card.kind]
  if (!describe || !card.cashflow) return null
  return <p className={text.note}>{describe(card.cashflow, watching ? `${watching}'s` : 'Your')}</p>
}
