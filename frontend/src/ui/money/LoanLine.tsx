import { useState } from 'react'
import type { Loan } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import { LOAN_STEP, repayLimit } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import lines from './Lines.module.css'
import styles from './LoanLine.module.css'

interface Props extends ActionSender { loan: Loan; cash: number; canBank: boolean }

/** One loan: what is left of it, what it costs, and how to be rid of it. */
export function LoanLine({ loan, cash, canBank, act, busy }: Props) {
  const { id, name, balance, payment } = loan
  const limit = repayLimit(loan, cash)
  const partial = id === 'bank'
  const [wanted, setWanted] = useState(limit)
  const amount = partial ? Math.min(Math.max(wanted, LOAN_STEP), limit) : limit
  const title = id === 'home' ? 'Home mortgage' : name
  const short = canBank && limit === 0 ? `, ${money((partial ? LOAN_STEP : balance) - cash)} short of repaying${partial ? ` ${money(LOAN_STEP)}` : ''}` : ''
  const repay = () => act({ type: 'repay', loanId: id, amount })

  return (
    <li className={lines.line}>
      <div className={styles.loan}>
        <div className={styles.about}>
          <p className={lines.main}><span>{title}</span><span className={lines.amount}>{money(balance)}</span></p>
          <p className={lines.detail}>{money(payment)} a month{short}</p>
        </div>
        {canBank && limit > 0 && !partial && (
          <Button className={styles.repay} disabled={busy} aria-label={`Repay ${title}, ${money(balance)}`} onClick={repay}>Repay</Button>
        )}
      </div>
      {canBank && limit > 0 && partial && (
        <div className={styles.part}>
          {limit > LOAN_STEP && <QuantityStepper label="Amount to repay" value={amount} max={limit} unit={LOAN_STEP} onChange={setWanted} />}
          <Button disabled={busy} onClick={repay}>Repay {money(amount)}, save {money((payment * amount) / balance)} a month</Button>
        </div>
      )}
    </li>
  )
}
