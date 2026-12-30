import type { Card, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { FactList, type Fact } from '../common/FactList'
import text from '../common/text.module.css'
import { oneOf } from '../logic/assetClass'
import { coverageAfter } from '../logic/coverage'
import { lost } from '../logic/haggling'
import { withSnag } from '../logic/takenCopy'

interface Props { card: Card; me: Player; mine: boolean; /** What it pays by: a month or, in The Good Life, a payday. */ period: string }

export function DealFacts({ card, me, mine, period }: Props) {
  const real = mine ? withSnag(card, me) : undefined // once it is bought, the truth takes the place of what was said
  const monthly = real?.cashflow ?? card.cashflow ?? 0
  const facts: Fact[] = [
    { label: `${monthly < 0 ? 'Costs' : 'Pays'}${mine ? ' you' : ''} each ${period}`, value: money(Math.abs(monthly)) },
    { label: 'Full price', value: money(card.price ?? 0) },
    { label: 'Similar ones sell for', value: money(real?.worth ?? card.worth ?? card.price ?? 0), explain: 'What a buyer would base an offer on. If it is well below the full price, you are paying too much, and may never get it back.' },
    { label: 'Mortgage', value: money(card.mortgage ?? 0) },
    { label: card.kind === 'property' ? 'Type of property' : 'Type of business', value: oneOf(card.class ?? '') },
  ]
  const grinding = me.ring === 'inner'
  const { now, after } = coverageAfter(me, monthly - (card.trade?.takes ?? 0))
  return (
    <>
      <FactList facts={facts} />
      {mine && !card.taken && !lost(card) && card.kind === 'business' && !card.sayso && <p className={text.quiet}>Start-ups sometimes close. One that has grown does not.</p>}
      {mine && grinding && !card.taken && !lost(card) && monthly > 0 && (
        <p className={text.quiet}>
          {after >= 100
            ? 'This would cover all your expenses and get you out of The Grind at the start of your next turn.'
            : `Your passive income would cover ${after}% of expenses, up from ${now}%.`}
        </p>
      )}
    </>
  )
}
