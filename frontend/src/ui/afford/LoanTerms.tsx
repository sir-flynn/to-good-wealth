import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { afterLoan } from '../logic/affording'
import { askingCost, isCooling } from '../logic/credit'

interface Props { me: Player; amount: number; /** What the thing itself pays or costs each month. */ monthly: number }

/** What is worth knowing before a loan is taken: what it does to the deal, and to a credit score marked down not long ago. */
export function LoanTerms({ me, amount, monthly }: Props) {
  return (
    <>
      {monthly !== 0 && `${afterLoan(me, amount, monthly)} `}
      {isCooling(me) && <>Asking again so soon marks your credit score down more.<Explain about="the harm in asking again">{askingCost(me)}</Explain></>}
    </>
  )
}
