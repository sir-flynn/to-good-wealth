import { useState } from 'react'
import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { BorrowButton } from '../afford/BorrowButton'
import { Lenders } from '../afford/Lenders'
import { RunwayThen } from '../afford/RunwayThen'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { ceiling, DEAR_LENDER, mostToBorrow, shareLoan } from '../logic/borrowing'
import { askingCost } from '../logic/credit'
import { borrowLimit, LOAN_STEP, monthlyPayment } from '../logic/loans'
import { runwayOf } from '../logic/runway'
import type { ActionSender } from '../turn/useAction'
import styles from './Borrowing.module.css'

/** Any amount that somebody would lend. Who that is and what it would do to every month stand above the button, to be passed on the way to it. */
export function BorrowForm({ me, canBank, act, busy }: ActionSender & { me: Player; canBank: boolean }) {
  const most = mostToBorrow(me)
  const [wanted, setWanted] = useState(LOAN_STEP)
  const amount = Math.min(wanted, most)
  const { dear, monthly } = shareLoan(me, amount)
  const runway = runwayOf(me, { cash: amount, monthly: -monthly })

  if (most === 0) return <p className={text.quiet}>{ceiling(me)}</p>
  return (
    <>
      <Sources me={me} />
      {canBank && (
        <>
          <QuantityStepper label="Amount to borrow" value={amount} max={most} unit={LOAN_STEP} onChange={setWanted} />
          {(dear > 0 || runway) && <p className={`${text.quiet} ${styles.terms}`}><Lenders me={me} amount={amount} />{runway && <RunwayThen runway={runway} />}</p>}
          <BorrowButton amount={amount} me={me} act={act} busy={busy} />
          <p className={text.quiet}>{askingCost(me)}</p>
        </>
      )}
    </>
  )
}

const each = `a month for each ${money(LOAN_STEP)}`

/** How far each lender goes, and its price. */
function Sources({ me }: { me: Player }) {
  const bank = borrowLimit(me)
  const { room = 0, price = 0 } = me.dear ?? {}
  return (
    <p>
      {bank > 0 ? `Up to ${money(bank)} from the bank, at ${money(monthlyPayment(me, LOAN_STEP))} ${each}.` : 'The bank will not lend you more today.'}
      {room > 0 && ` ${bank > 0 ? 'Then up' : 'Up'} to ${money(room)} from ${DEAR_LENDER}, at ${money(price)}${bank > 0 ? '' : ` ${each}`}.`}
    </p>
  )
}
