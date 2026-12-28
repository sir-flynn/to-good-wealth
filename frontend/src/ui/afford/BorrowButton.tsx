import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { borrowing, shareLoan } from '../logic/borrowing'
import type { ActionSender } from '../turn/useAction'
import { TwoLines } from './TwoLines'

interface Props extends ActionSender { amount: number; me: Player }

/** Borrows this much, and says what it costs for as long as it is owed. */
export const BorrowButton = ({ amount, me, act, busy }: Props) => (
  <Button disabled={busy} onClick={() => act(borrowing(me, amount))}>
    <TwoLines detail={`${money(shareLoan(me, amount).monthly)} a month until repaid`}>Borrow {money(amount)}</TwoLines>
  </Button>
)
