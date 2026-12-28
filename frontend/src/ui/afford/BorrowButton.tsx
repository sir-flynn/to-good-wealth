import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { borrowing, mostToBorrow, shareLoan } from '../logic/borrowing'
import { useOpenPanel } from '../panels'
import type { ActionSender } from '../turn/useAction'
import styles from './BorrowButton.module.css'

interface Props extends ActionSender { amount: number; me: Player; /** Whether anybody would lend that much. */ inReach: boolean }

/** Borrows just enough, with what it adds to every month. Where nobody lends that much, it leads to what they would. */
export function BorrowButton({ amount, me, inReach, act, busy }: Props) {
  const open = useOpenPanel()
  const most = mostToBorrow(me)
  const [name, detail] = inReach
    ? [`Borrow ${money(amount)}`, `for ${money(shareLoan(me, amount).monthly)} a month`]
    : ['Borrow', most > 0 ? `${money(most)} at most` : 'you are at the limit']
  return (
    <Button disabled={busy} aria-haspopup={inReach ? undefined : 'dialog'} onClick={() => (inReach ? act(borrowing(me, amount)) : open('borrowing'))}>
      <span>{name} <span className={styles.monthly}>{detail}</span></span>
    </Button>
  )
}
