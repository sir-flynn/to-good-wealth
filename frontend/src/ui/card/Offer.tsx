import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { Purchase } from '../afford/Purchase'
import text from '../common/text.module.css'
import { offerCopy } from '../logic/cardCopy'
import { cashNeeded, monthlyGain } from '../logic/cardMoney'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode; /** Yes and no look alike, where which is wiser is for the player to work out. */ even?: boolean }

/** A yes-or-no card. The button that says no comes in as children. */
export function Offer({ card, me, act, children, ...rest }: Props) {
  const { accept, reward } = offerCopy(card, me)
  return (
    <>
      {reward && <p className={text.quiet}>{reward}</p>}
      <Purchase {...rest} price={cashNeeded(card)} monthly={monthlyGain(card)} label={accept} onBuy={() => act({ type: 'buy' })} me={me} act={act}>
        {children}
      </Purchase>
    </>
  )
}
