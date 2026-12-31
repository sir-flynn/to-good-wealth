import { useState } from 'react'
import type { Loan, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import { capital } from '../logic/balanceSheet'
import { inSteps, LOAN_STEP, mustWait, repayLimit, setsFree } from '../logic/loans'
import { loanRate } from '../logic/rates'
import type { ActionSender } from '../turn/useAction'
import text from '../common/text.module.css'
import lines from './Lines.module.css'
import styles from './LoanLine.module.css'

interface Props extends ActionSender { loan: Loan; me: Player; canBank: boolean }

/** One loan: what is left of it, what it costs, and how to be rid of it. */
export function LoanLine({ loan, me, canBank, act, busy }: Props) {
  const { id, name, balance, payment } = loan
  const limit = repayLimit(loan, me)
  const partial = inSteps(loan)
  const [wanted, setWanted] = useState(limit)
  const amount = partial ? Math.min(Math.max(wanted, LOAN_STEP), limit) : limit
  const title = id === 'home' ? 'Home mortgage' : name
  const short = canBank && limit === 0 && !mustWait(loan, me) ? `, ${money((partial ? LOAN_STEP : balance) - me.cash)} short of repaying${partial ? ` ${money(LOAN_STEP)}` : ''}` : ''
  const saves = (payment * amount) / balance
  const rate = loanRate(loan, me)
  const repay = () => act({ type: 'repay', loanId: id, amount })

  return (
    <li className={lines.line}>
      <p className={lines.main}><span>{title}</span><span className={lines.amount}>{money(balance)}</span></p>
      <div className={styles.cost}>
        {canBank && limit > 0 && !partial && <p className={lines.detail}>{capital(rate)}</p>}
        {!(canBank && limit > 0 && !partial) && <p className={lines.detail}>{money(payment)} a month, at {rate}{short}</p>}
        {canBank && limit > 0 && !partial && (
          <Button className={styles.repay} disabled={busy} aria-label={`Repay ${title}, ${money(balance)}, and save ${money(payment)} a month`} onClick={repay}>Repay, save {money(payment)} a month</Button>
        )}
      </div>
      {canBank && limit > 0 && partial && (
        <div className={styles.part}>
          {limit > LOAN_STEP && <QuantityStepper label="Amount to repay" value={amount} max={limit} unit={LOAN_STEP} onChange={setWanted} />}
          <Button disabled={busy} onClick={repay}>Repay {money(amount)}, save {money(saves)} a month</Button>
        </div>
      )}
      {canBank && limit > 0 && setsFree(me, saves) && <p className={text.note}>That gets you out of The Grind at the start of your next turn.</p>}
    </li>
  )
}
