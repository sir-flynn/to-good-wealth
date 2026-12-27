import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { offerCopy } from '../logic/cardCopy'
import { acceptCost } from '../logic/cardMoney'
import type { ActionSender } from '../turn/useAction'
import { BorrowOffer } from './BorrowOffer'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode; /** Yes and no look alike, where which is wiser is for the player to work out. */ even?: boolean }

/** A yes-or-no card. The button that says no comes in as children. */
export function Offer({ card, state, me, act, busy, even, children }: Props) {
  const cost = acceptCost(card)
  if (cost > me.cash && card.kind === 'giving') return <ButtonRow note="You do not have it to spare today, and nobody is counting.">{children}</ButtonRow>
  if (cost > me.cash) return <BorrowOffer price={cost} state={state} me={me} act={act} busy={busy}>{children}</BorrowOffer>
  const { accept, reward } = offerCopy(card, me)
  return (
    <>
      {reward && <p className={text.quiet}>{reward}</p>}
      <ButtonRow>
        <Button primary={!even && card.kind !== 'giving'} disabled={busy} onClick={() => act({ type: 'buy' })}>{accept}</Button>
        {children}
      </ButtonRow>
    </>
  )
}
