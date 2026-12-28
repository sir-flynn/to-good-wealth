import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { afterLoan } from '../logic/affording'
import { shareLoan } from '../logic/borrowing'
import { askingCost, isCooling } from '../logic/credit'
import { runwayOf } from '../logic/runway'
import { Lenders } from './Lenders'
import { RunwayThen } from './RunwayThen'

interface Props { me: Player; amount: number; price: number; /** What the thing itself pays or costs each month. */ monthly: number; /** A hotel, whose bill comes with every payday but the first. */ stay: boolean }

/** What is worth knowing before a loan is taken: who lends it, what it does to the deal or, where it cannot be carried, to every month, and to a credit score marked down not long ago. */
export function LoanTerms({ me, amount, price, monthly, stay }: Props) {
  const runway = runwayOf(me, { cash: amount - price, monthly: monthly - shareLoan(me, amount).monthly })
  return (
    <>
      <Lenders me={me} amount={amount} />
      {runway ? <RunwayThen runway={runway} /> : monthly !== 0 && `${afterLoan(me, amount, monthly)} `}
      {stay && 'The hotel\'s bill comes on top, from the second payday. '}
      {isCooling(me) && <>Asking so soon hurts your credit.<Explain about="the harm in asking again">{askingCost(me)}</Explain></>}
    </>
  )
}
