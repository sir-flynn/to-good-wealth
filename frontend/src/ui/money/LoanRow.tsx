import { useState } from 'react'
import type { Loan, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { LOAN_STEP, repayLimit } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import styles from './Row.module.css'

interface Props extends ActionSender { loan: Loan; me: Player; canBank: boolean }

export function LoanRow({ loan, me, canBank, act, busy }: Props) {
  const { cash } = me
  const limit = repayLimit(loan, cash)
  const [wanted, setWanted] = useState(limit)
  const partial = loan.id === 'bank'
  const amount = partial ? Math.min(Math.max(wanted, LOAN_STEP), limit) : limit
  const saving = (loan.payment * amount) / loan.balance

  return (
    <div className={styles.form}>
      <p className={styles.row}>
        <span>
          <strong>{loan.name}</strong>
          <span className={text.quiet}>{money(loan.payment)} a month</span>
        </span>
        <span className={styles.amount}>{money(loan.balance)}</span>
      </p>
      {canBank && limit > 0 && (
        <>
          {partial && limit > LOAN_STEP && (
            <QuantityStepper label="Amount to repay" value={amount} max={limit} unit={LOAN_STEP} onChange={setWanted} />
          )}
          <Button disabled={busy} onClick={() => act({ type: 'repay', loanId: loan.id, amount })}>
            Repay {money(amount)}, save {money(saving)} a month
          </Button>
        </>
      )}
      {canBank && limit === 0 && (
        <p className={text.quiet}>
          {partial ? `Repay in steps of ${money(LOAN_STEP)}.` : 'Has to be repaid in one go.'} You are{' '}
          {money((partial ? LOAN_STEP : loan.balance) - cash)} short.
        </p>
      )}
    </div>
  )
}
