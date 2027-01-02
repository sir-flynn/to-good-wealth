import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { Purchase } from '../afford/Purchase'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { alreadyStamped, offerCopy } from '../logic/cardCopy'
import { cashNeeded, monthlyGain } from '../logic/cardMoney'
import { choosesQuarter, QuarterChoice } from '../quarters/QuarterChoice'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode; /** An offer for less is being chosen. */ talking?: boolean; /** Yes and no look alike, where which is wiser is for the player to work out. */ even?: boolean }

/** A yes-or-no card. The button that says no comes in as children. */
export function Offer({ card, state, me, act, even, children, ...rest }: Props) {
  const giving = card.kind === 'giving'
  const price = cashNeeded(card)
  if (giving && price > me.cash) return <ButtonRow note="You do not have it to spare today, and nobody is counting.">{children}</ButtonRow>
  const { accept, reward } = offerCopy(card, me, state)
  return (
    <>
      {reward && <p className={text.quiet}>{reward}</p>}
      <Purchase {...rest} state={state} even={even || giving || alreadyStamped(card, me)} price={price} monthly={monthlyGain(card, me)} stay={card.kind === 'residency'} label={accept} yes={choosesQuarter(card, state) && <QuarterChoice card={card} state={state} me={me} act={act} busy={rest.busy} />} onBuy={() => act({ type: 'buy' })} me={me} act={act}>
        {children}
      </Purchase>
    </>
  )
}
