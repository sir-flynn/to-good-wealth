import { useEffect, useRef, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { ButtonRow } from '../common/ButtonRow'
import { shortfall } from '../logic/borrowing'
import { bankOpen } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import { BorrowButton } from './BorrowButton'
import { BuyButton } from './BuyButton'
import { Ceiling } from './Ceiling'
import { LoanTerms } from './LoanTerms'

interface Props extends ActionSender {
  price: number
  /** What the button that says yes is called. */
  label: string
  onBuy: () => void
  state: GameState
  me: Player
  /** What it pays or costs each month, to set beside a loan. */
  monthly?: number
  /** Anything else it takes that the player does not have yet. */
  lacking?: string | null
  /** Yes and no look alike. */
  even?: boolean
  /** The other choices. */
  children?: ReactNode
}

/** Everything with a price is bought here: yes, a loan for whatever is missing with what it would do, and the other choices. */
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

  const note = gap && (gap.inReach ? <LoanTerms me={me} amount={gap.borrow} price={price} monthly={monthly} /> : <Ceiling me={me} short={gap.short} />)
  return (
    <ButtonRow note={note}>
      <BuyButton ref={buy} primary={!even} lacking={gap ? `${money(gap.short)} short` : lacking} disabled={busy} onClick={onBuy}>{label}</BuyButton>
      {gap && bankOpen(state, me) && <BorrowButton amount={gap.borrow} inReach={gap.inReach} me={me} act={act} busy={busy} />}
      {children}
    </ButtonRow>
  )
}
