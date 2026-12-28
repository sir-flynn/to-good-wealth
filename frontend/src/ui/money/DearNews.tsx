import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { dearHindsight, justOver } from '../logic/dearHindsight'

/** At the start of a turn: how a loan from the dearer lender turned out, once it has been paid off here or on the way out of The Grind. */
export function DearNews({ state, me }: { state: GameState; me: Player }) {
  const loan = justOver(state, me, me.ring === 'inner' ? 'repaid' : 'left')
  return loan && <p className={text.quiet}>{dearHindsight(loan)}</p>
}
