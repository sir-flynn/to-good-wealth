import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { aboutDear, DEAR_LENDER, lenders } from '../logic/borrowing'

/** Who lends what, when the bank will not lend it all. */
export function Lenders({ me, amount }: { me: Player; amount: number }) {
  const who = lenders(me, amount)
  return who && <>{who}<Explain about={DEAR_LENDER}>{aboutDear(me, amount)}</Explain> </>
}
