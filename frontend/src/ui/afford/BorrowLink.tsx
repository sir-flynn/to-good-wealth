import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { mostToBorrow } from '../logic/borrowing'
import { useOpenPanel } from '../panels'
import { TwoLines } from './TwoLines'

/** Leads to where any amount can be borrowed, for a price nobody lends enough for or something bought in any quantity. */
export function BorrowLink({ me, busy }: { me: Player; busy: boolean }) {
  const open = useOpenPanel()
  const most = mostToBorrow(me)
  return (
    <Button disabled={busy} aria-haspopup="dialog" onClick={() => open('borrowing')}>
      <TwoLines detail={most > 0 ? `${money(most)} at most` : 'you are at the limit'}>Borrow</TwoLines>
    </Button>
  )
}
