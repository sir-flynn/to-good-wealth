import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { monthlyPayment } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import styles from './BorrowButton.module.css'

/** Borrows just enough, with what it adds to every month. */
export function BorrowButton({ amount, me, act, busy }: ActionSender & { amount: number; me: Player }) {
  return (
    <Button disabled={busy} onClick={() => act({ type: 'borrow', amount })}>
      <span>
        Borrow {money(amount)} <span className={styles.monthly}>for {money(monthlyPayment(me, amount))} a month</span>
      </span>
    </Button>
  )
}
