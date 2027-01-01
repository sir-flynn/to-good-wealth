import type { Player } from '../../net/protocol'
import { CoverPast } from '../insurance/CoverPast'
import { DEAR_LENDER } from '../logic/borrowing'
import { dearLoans } from '../logic/dearHindsight'
import { coverOf } from '../logic/insurance'
import { pensionHindsight } from '../logic/pension'
import { PensionResult } from '../pension/PensionResult'
import { DearLoans } from './DearLoans'
import { Part } from '../table/Pages'
import { Spread } from './Page'

/** What choices made in The Grind came to. */
export function LookingBack({ me }: { me: Player }) {
  const { past } = coverOf(me)
  const parts = [
    me.pension && pensionHindsight(me.pension).length > 0 && <Part key="pension" title="Your pension"><PensionResult me={me} /></Part>,
    past.length > 0 && <Part key="cover" title="Your insurance"><CoverPast past={past} /></Part>,
    dearLoans(me).length > 0 && <Part key="dear" title={DEAR_LENDER}><DearLoans me={me} /></Part>,
  ].filter(Boolean)
  return <Spread left={parts[0]} right={parts.length > 1 && parts.slice(1)} picture="kind:craze" />
}
