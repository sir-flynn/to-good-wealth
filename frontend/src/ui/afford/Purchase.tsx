import { useEffect, useRef, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { ButtonRow } from '../common/ButtonRow'
import { afterLoan } from '../logic/affording'
import { askingCost } from '../logic/credit'
import { shortfall } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import { BorrowButton } from './BorrowButton'
import { BuyButton } from './BuyButton'
import { Refusal } from './Refusal'

interface Props extends ActionSender {
  price: number
  /** What the button that says yes is called. */
  label: string
  onBuy: () => void
  state: GameState
  me: Player
  /** What it pays each month, to set against a loan. */
  monthly?: number
  /** Anything else it takes that the player does not have yet. */
  lacking?: string | null
  /** Yes and no look alike. */
  even?: boolean
  /** The other choices. */
  children?: ReactNode
}

/** Everything with a price is bought here: yes, a loan where one would cover the gap, or why there is none, and the other choices. */
export function Purchase({ price, label, onBuy, state, me, act, busy, monthly = 0, lacking, even, children }: Props) {
  const buy = useRef<HTMLButtonElement>(null)
  const gap = shortfall(price, me, state)
  const canBuy = !gap && !lacking

  // The loan's button goes once it has done its job, so bring keyboard users to the one it was for.
  const could = useRef(canBuy)
  useEffect(() => {
    if (canBuy && !could.current && document.activeElement === document.body) buy.current?.focus({ preventScroll: true })
    could.current = canBuy
  }, [canBuy])

  const cooling = (me.credit?.cooling ?? 0) > 0
  const terms = gap?.canBorrow ? [monthly > 0 && afterLoan(me, gap.borrow, monthly), cooling && askingCost(me)].filter(Boolean).join(' ') : ''
  const note = gap && !gap.canBorrow ? <Refusal me={me} /> : terms
  return (
    <ButtonRow note={note}>
      <BuyButton ref={buy} primary={!even} lacking={gap ? `${money(gap.short)} short` : lacking} disabled={busy} onClick={onBuy}>{label}</BuyButton>
      {gap?.canBorrow && <BorrowButton amount={gap.borrow} me={me} act={act} busy={busy} />}
      {children}
    </ButtonRow>
  )
}
