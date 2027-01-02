import type { Hidden } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { hiddenFacts, hiddenRisk } from '../logic/hidden'

const thingsOf = ({ things }: Hidden) => things.map((thing) => `“${thing}”`).join(' and ')

/** What somebody has not told the Ministry, what telling it costs and what not telling it may. */
export const HiddenFacts = ({ hidden }: { hidden: Hidden }) => (
  <>
    <p className={text.quiet}>{thingsOf(hidden)}. Only you can see this.</p>
    <FactList facts={hiddenFacts(hidden)} />
    <p className={text.quiet}>{hiddenRisk(hidden)}</p>
  </>
)

/** What a letter about it leaves out, for below that letter. */
export const HiddenWords = ({ hidden }: { hidden: Hidden }) => (
  <>
    <p className={text.quiet}>It is about {thingsOf(hidden)}.</p>
    <p className={text.quiet}>{hiddenRisk(hidden)}</p>
  </>
)
