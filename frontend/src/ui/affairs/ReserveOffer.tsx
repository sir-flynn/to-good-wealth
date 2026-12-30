import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { BuyButton } from '../afford/BuyButton'
import type { ActionSender } from '../turn/useAction'

/** Puts part of the price down on a dream that cannot be bought today. */
export const ReserveOffer = ({ reserve, me, act, busy }: ActionSender & { reserve: number; me: Player }) => (
  <BuyButton primary cue="ui-confirm" lacking={reserve > me.cash ? `${money(reserve - me.cash)} short` : null} disabled={busy} onClick={() => act({ type: 'buy' })}>
    Put down {money(reserve)}
  </BuyButton>
)
