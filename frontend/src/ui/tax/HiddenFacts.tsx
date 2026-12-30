import type { Hidden } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { hiddenFacts, hiddenRisk } from '../logic/hidden'

/** What somebody has not told the Ministry, what telling it costs and what not telling it may. */
export const HiddenFacts = ({ hidden }: { hidden: Hidden }) => (
  <>
    <p className={text.quiet}>{hidden.things.map((thing) => `“${thing}”`).join(' and ')}. Only you can see this.</p>
    <FactList facts={hiddenFacts(hidden)} />
    <p className={text.quiet}>{hiddenRisk(hidden)}</p>
  </>
)
