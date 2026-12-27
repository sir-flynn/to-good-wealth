import { money } from '../../net/money'
import { coverOf } from '../logic/insurance'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { InsuranceSection } from './InsuranceSection'

/** A quote that lapses when the player rolls. */
export function CoverDecision(props: DecisionProps) {
  const { quote } = coverOf(props.me)
  if (!quote) return null
  return (
    <Decision title={quote.name} detail={`${money(quote.premium)} a month cover, until you roll.`} sheet="Is it worth covering?">
      <InsuranceSection {...props} />
    </Decision>
  )
}
