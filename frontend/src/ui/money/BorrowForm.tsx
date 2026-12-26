import { useState } from 'react'
import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { askingCost } from '../logic/credit'
import { borrowLimit, LOAN_STEP, monthlyPayment } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import styles from './Row.module.css'

export function BorrowForm({ me, act, busy }: ActionSender & { me: Player }) {
  const limit = borrowLimit(me)
  const [wanted, setWanted] = useState(LOAN_STEP)
  const amount = Math.min(wanted, limit)

  if (limit === 0) {
    return <p className={text.quiet}>The bank will not lend you more: if your loan got dearer, the payments could leave you losing money every month.</p>
  }
  return (
    <div className={styles.form}>
      <p>
        Borrow up to {money(limit)}
        <Explain about="the limit">The bank checks that you could still pay every month if its rate went to 6%, the highest it ever goes, and your credit score slipped a band.</Explain>
      </p>
      <QuantityStepper label="Amount to borrow" value={amount} max={limit} unit={LOAN_STEP} onChange={setWanted} />
      <Button disabled={busy} onClick={() => act({ type: 'borrow', amount })}>
        Borrow {money(amount)}
      </Button>
      <p className={text.quiet}>Adds {money(monthlyPayment(me, amount))} a month to your expenses at your current rate, until you repay it. {askingCost(me)}</p>
    </div>
  )
}
