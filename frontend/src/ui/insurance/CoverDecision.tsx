import { money } from '../../net/money'
import { Section } from '../common/Section'
import { coverOf } from '../logic/insurance'
import { bankOpen } from '../logic/loans'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { UMBRELLA } from '../turn/emblems'
import { CoverPast } from './CoverPast'
import { CoverPolicies } from './CoverPolicies'
import { CoverQuote } from './CoverQuote'

/** A quote that lapses when the player rolls. */
export function CoverDecision({ state, me, act, busy }: DecisionProps) {
  const { quote, policies, past } = coverOf(me)
  if (!quote) return null
  return (
    <Decision title={`Insurance offer: ${quote.name}`} detail={`${money(quote.premium)} a month cover, until you roll.`} sheet="Is it worth covering?" emblem={UMBRELLA}>
      <CoverQuote quote={quote} me={me} open act={act} busy={busy} />
      {policies.length > 0 && <Section title="What you have already"><CoverPolicies me={me} canPay={bankOpen(state, me)} act={act} busy={busy} /></Section>}
      {past.length > 0 && <Section title="How it turned out before"><CoverPast past={past} /></Section>}
    </Decision>
  )
}
