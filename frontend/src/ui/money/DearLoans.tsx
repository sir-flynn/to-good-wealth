import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { dearHindsight, dearLoans } from '../logic/dearHindsight'

/** What each loan from the dearer lender has cost, and what came of it. */
export const DearLoans = ({ me }: { me: Player }) =>
  dearLoans(me).map((loan) => <p key={loan.id} className={text.body}>{dearHindsight(loan)}</p>)
