import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { BuyButton } from '../afford/BuyButton'
import type { ActionSender } from '../turn/useAction'

/** Puts part of the price down on a dream that cannot be bought today. It looks like the answers beside it. */
export const DreamReserve = ({ reserve, me, act, busy }: ActionSender & { reserve: number; me: Player }) => (
  <BuyButton cue="ui-confirm" lacking={reserve > me.cash ? `${money(reserve - me.cash)} short` : null} disabled={busy} onClick={() => act({ type: 'buy' })}>
    Put down {money(reserve)}
  </BuyButton>
)
