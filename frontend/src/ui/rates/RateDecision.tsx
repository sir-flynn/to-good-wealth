import { bankOpen } from '../logic/loans'
import { percent } from '../logic/rates'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { BANK } from '../turn/emblems'
import { InterestRates } from './InterestRates'

/** A fixed deal, for as long as they are on offer. */
export function RateDecision({ state, me, act, busy }: DecisionProps) {
  const { rates } = state
  if (!rates) return null
  const until = rates.decisionIn > 1 ? 'Still open next turn.' : 'Last chance to take it.'
  return (
    <Decision title="Fix your rate?" detail={`${percent(rates.fix)} on offer. ${until}`} sheet="Interest rates" emblem={BANK}>
      <InterestRates rates={rates} me={me} canBank={bankOpen(state, me)} act={act} busy={busy} />
    </Decision>
  )
}
