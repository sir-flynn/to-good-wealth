import { useState } from 'react'
import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { askingCost } from '../logic/credit'
import { borrowLimit, LOAN_STEP, monthlyPayment } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'

export function BorrowForm({ me, canBank, act, busy }: ActionSender & { me: Player; canBank: boolean }) {
  const limit = borrowLimit(me)
  const [wanted, setWanted] = useState(LOAN_STEP)
  const amount = Math.min(wanted, limit)

  if (limit === 0) return <p className={text.quiet}>The bank will not lend you more: if rates rose, the payments could leave you losing money every month.</p>
  if (!canBank) return <p className={text.quiet}>Up to {money(limit)}, on your own turn. Each {money(LOAN_STEP)} costs {money(monthlyPayment(me, LOAN_STEP))} a month.</p>
  return (
    <>
      <p>Up to {money(limit)}</p>
      <QuantityStepper label="Amount to borrow" value={amount} max={limit} unit={LOAN_STEP} onChange={setWanted} />
      <Button disabled={busy} onClick={() => act({ type: 'borrow', amount })}>Borrow {money(amount)}</Button>
      <p className={text.quiet}>Costs {money(monthlyPayment(me, amount))} a month until you repay it. {askingCost(me)}</p>
    </>
  )
}
