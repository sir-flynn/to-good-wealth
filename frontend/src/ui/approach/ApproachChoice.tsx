import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { Approach, Card, GameState, Player } from '../../net/protocol'
import { Offer } from '../card/Offer'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { CHECK_EXPLAINED } from '../logic/approach'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; approach: Approach; state: GameState; me: Player; children: ReactNode }

/** Pays a little to find out more. It sits beside the price, so that the clues and both answers stay in view. */
export function CheckFirst({ approach: { fee, check, reveal }, me, act, busy }: ActionSender & { approach: Approach; me: Player }) {
  if (check || reveal || fee > me.cash) return null
  return <Button disabled={busy} onClick={() => act({ type: 'check' })}>Check first, {money(fee)}</Button>
}

/** Say yes or no, with a word on finding out more first. */
export function ApproachChoice({ approach: { fee, check }, children, ...offer }: Props) {
  const { me } = offer
  const canCheck = !check && fee <= me.cash
  return (
    <>
      {canCheck && <p className={text.quiet}>Not sure? Pay to have it checked first.<Explain about="a check">{CHECK_EXPLAINED}</Explain></p>}
      <Offer {...offer} even>
        {children}
      </Offer>
    </>
  )
}
