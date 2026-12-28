import type { Player } from '../../net/protocol'
import { Column, Columns } from '../common/Column'
import { CoverPast } from '../insurance/CoverPast'
import { DEAR_LENDER } from '../logic/borrowing'
import { dearLoans } from '../logic/dearHindsight'
import { coverOf } from '../logic/insurance'
import { pensionHindsight } from '../logic/pension'
import { PensionResult } from '../pension/PensionResult'
import { DearLoans } from './DearLoans'

/** What choices made in The Grind came to. */
export function LookingBack({ me }: { me: Player }) {
  const { past } = coverOf(me)
  return (
    <Columns>
      {me.pension && pensionHindsight(me.pension).length > 0 && <Column title="Your pension"><PensionResult me={me} /></Column>}
      {past.length > 0 && <Column title="Your insurance"><CoverPast past={past} /></Column>}
      {dearLoans(me).length > 0 && <Column title={DEAR_LENDER}><DearLoans me={me} /></Column>}
    </Columns>
  )
}
