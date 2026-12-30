import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { Approach, Card, GameState, Player } from '../../net/protocol'
import { BuyButton } from '../afford/BuyButton'
import { Offer } from '../card/Offer'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { CHECK_EXPLAINED } from '../logic/approach'
import { cashNeeded } from '../logic/cardMoney'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; approach: Approach; state: GameState; me: Player; children: ReactNode }

/** Pays a little to find out more. It sits beside the price, so that the clues and both answers stay in view, or among the answers when a stranger asks for more than the player has. */
export function CheckFirst({ approach: { fee, check, reveal }, survey, me, act, busy }: ActionSender & { approach: Approach; me: Player; /** Of something for sale, not of a stranger. */ survey?: boolean }) {
  if (check || reveal) return null
  return <BuyButton lacking={fee > me.cash ? `${money(fee - me.cash)} short` : null} disabled={busy} onClick={() => act({ type: 'check' })}>{survey ? 'Have it surveyed' : 'Check first'}, {fee > 0 ? money(fee) : 'free'}</BuyButton>
}

/** Say yes or no to a stranger, with a word on finding out more first. */
export function ApproachChoice({ approach, children, ...offer }: Props) {
  const { fee, check } = approach
  const { me, act, busy, card } = offer
  const canCheck = !check && fee <= me.cash
  return (
    <>
      {canCheck && <p className={text.quiet}>Not sure? Pay to have it checked first.<Explain about="a check">{CHECK_EXPLAINED}</Explain></p>}
      <Offer {...offer} even>
        {cashNeeded(card) > me.cash && <CheckFirst approach={approach} me={me} act={act} busy={busy} />}
        {children}
      </Offer>
    </>
  )
}
