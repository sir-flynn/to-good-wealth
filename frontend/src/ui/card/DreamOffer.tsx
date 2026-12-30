import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { ReserveOffer } from '../affairs/ReserveOffer'
import { Purchase } from '../afford/Purchase'
import { cashNeeded } from '../logic/cardMoney'
import { dreamGap, dreamOf } from '../logic/progress'
import { plural } from '../logic/words'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode }

/** The player's own dream, which takes stamps as well as cash. */
export function DreamOffer({ card, state, me, act, busy, children }: Props) {
  const dream = dreamOf(state, me)
  const stamps = dream ? dreamGap(me, dream).stamps : 0
  return (
    <Purchase price={cashNeeded(card)} label={`Buy ${card.title}`} lacking={stamps > 0 ? `${plural(stamps, 'stamp')} short` : null}
      onBuy={() => act({ type: 'buy' })} state={state} me={me} act={act} busy={busy}>
      {card.reserve && <ReserveOffer reserve={card.reserve} me={me} act={act} busy={busy} />}
      {children}
    </Purchase>
  )
}
