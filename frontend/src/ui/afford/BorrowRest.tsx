import type { GameState, Player } from '../../net/protocol'
import type { Shortfall } from '../logic/borrowing'
import { lendersOpen } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import { BorrowButton } from './BorrowButton'
import { BorrowLink } from './BorrowLink'

interface Props extends ActionSender { gap: Shortfall; state: GameState; me: Player }

/** Borrows the rest of a price or, where nobody lends that much, leads to what they would. Never missing on a player's own turn in The Grind. */
export function BorrowRest({ gap, state, me, act, busy }: Props) {
  if (!lendersOpen(state, me)) return null
  return gap.inReach ? <BorrowButton amount={gap.borrow} me={me} act={act} busy={busy} /> : <BorrowLink me={me} busy={busy} />
}
