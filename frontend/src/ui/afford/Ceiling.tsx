import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { ceiling, mostToBorrow } from '../logic/borrowing'

/** Why even borrowing will not reach a price. */
export function Ceiling({ me, short }: { me: Player; short: number }) {
  if (me.ring === 'outer') return 'There are no loans in The Good Life.'
  const most = mostToBorrow(me)
  return (
    <>
      {most > 0 ? `Everything you could borrow leaves you ${money(short - most)} short.` : 'You have borrowed all that anybody will lend you.'}
      <Explain about="the most you can borrow">{ceiling(me)}</Explain>
    </>
  )
}
