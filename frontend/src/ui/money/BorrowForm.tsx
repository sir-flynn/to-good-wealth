import { useState } from 'react'
import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Lenders } from '../afford/Lenders'
import { RunwayThen } from '../afford/RunwayThen'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { borrowing, ceiling, DEAR_LENDER, mostToBorrow, shareLoan } from '../logic/borrowing'
import { askingCost } from '../logic/credit'
import { borrowLimit, LOAN_STEP, monthlyPayment } from '../logic/loans'
import { runwayOf } from '../logic/runway'
import type { ActionSender } from '../turn/useAction'

/** Any amount that somebody would lend, with who that is and what it would do to every month. */
export function BorrowForm({ me, canBank, act, busy }: ActionSender & { me: Player; canBank: boolean }) {
  const most = mostToBorrow(me)
  const [wanted, setWanted] = useState(LOAN_STEP)
  const amount = Math.min(wanted, most)
  const { monthly } = shareLoan(me, amount)
  const runway = runwayOf(me, { cash: amount, monthly: -monthly })

  if (most === 0) return <p className={text.quiet}>{ceiling(me)}</p>
  return (
    <>
      <Sources me={me} />
      {!canBank ? <p className={text.quiet}>You can borrow on your own turn.</p> : (
        <>
          <QuantityStepper label="Amount to borrow" value={amount} max={most} unit={LOAN_STEP} onChange={setWanted} />
          <Button disabled={busy} onClick={() => act(borrowing(me, amount))}>Borrow {money(amount)} for {money(monthly)} a month</Button>
          <p className={text.quiet}>
            <Lenders me={me} amount={amount} />
            {runway && <RunwayThen runway={runway} />}
            {askingCost(me)}
          </p>
        </>
      )}
    </>
  )
}

/** How far each lender goes, and its price. */
function Sources({ me }: { me: Player }) {
  const bank = borrowLimit(me)
  const { room = 0, price = 0 } = me.dear ?? {}
  return (
    <p>
      {bank > 0 ? `Up to ${money(bank)} from the bank, at ${money(monthlyPayment(me, LOAN_STEP))} a month for each ${money(LOAN_STEP)}.` : 'The bank will not lend you more today.'}
      {room > 0 && ` ${bank > 0 ? 'Then up' : 'Up'} to ${money(room)} from ${DEAR_LENDER}, at ${money(price)}.`}
    </p>
  )
}
