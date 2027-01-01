import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { Card, GameState, Player } from '../../net/protocol'
import { BuyButton } from '../afford/BuyButton'
import { Purchase } from '../afford/Purchase'
import { cashNeeded } from '../logic/cardMoney'
import { dreamGap, dreamOf } from '../logic/progress'
import { plural } from '../logic/words'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode }

/** Puts part of the price down on a dream that cannot be bought today. It looks like the answers beside it. */
const DreamReserve = ({ reserve, me, act, busy }: ActionSender & { reserve: number; me: Player }) => (
  <BuyButton cue="ui-confirm" lacking={reserve > me.cash ? `${money(reserve - me.cash)} short` : null} disabled={busy} onClick={() => act({ type: 'buy' })}>
    Put down {money(reserve)}
  </BuyButton>
)

/** The player's own dream, which takes stamps as well as cash. */
export function DreamOffer({ card, state, me, act, busy, children }: Props) {
  const dream = dreamOf(state, me)
  const stamps = dream ? dreamGap(me, dream).stamps : 0
  return (
    <Purchase even price={cashNeeded(card)} label={`Buy ${card.title}`} lacking={stamps > 0 ? `${plural(stamps, 'stamp')} short` : null}
      onBuy={() => act({ type: 'buy' })} state={state} me={me} act={act} busy={busy}>
      {card.reserve && <DreamReserve reserve={card.reserve} me={me} act={act} busy={busy} />}
      {children}
    </Purchase>
  )
}
