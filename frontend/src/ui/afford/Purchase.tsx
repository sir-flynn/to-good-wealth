import { useEffect, useRef, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { ButtonRow } from '../common/ButtonRow'
import { shortfall } from '../logic/borrowing'
import type { ActionSender } from '../turn/useAction'
import { BorrowRest } from './BorrowRest'
import { BuyButton } from './BuyButton'
import { GapNote } from './GapNote'

interface Props extends ActionSender {
  price: number
  /** What the button that says yes is called. */
  label: string
  onBuy: () => void
  state: GameState
  me: Player
  /** What it pays or costs each month, to set beside a loan. */
  monthly?: number
  /** A deal, whose sum is left to the player. */
  deal?: boolean
  /** A hotel, whose bill comes with every payday but the first. */
  stay?: boolean
  /** While an offer for less is being chosen, since a loan's terms are for this price. */
  talking?: boolean
  /** Anything else it takes that the player does not have yet. */
  lacking?: string | null
  /** Yes and no look alike. */
  even?: boolean
  /** Several ways of saying yes, in place of one, for whoever has the money. */
  yes?: ReactNode
  /** The other choices. */
  children?: ReactNode
}

/** Everything with a price is bought here: yes, a loan for whatever is missing with what it would do, and the other choices. */
export function Purchase({ price, label, onBuy, state, me, act, busy, monthly, deal, stay, talking, lacking, even, yes, children }: Props) {
  const buy = useRef<HTMLButtonElement>(null)
  const gap = shortfall(price, me, state)
  const canBuy = !gap && !lacking

  // The loan's button goes once it has done its job, so bring keyboard users to the one it was for.
  const could = useRef(canBuy)
  useEffect(() => {
    if (canBuy && !could.current && document.activeElement === document.body) buy.current?.focus({ preventScroll: true })
    could.current = canBuy
  }, [canBuy])

  const note = gap && !talking && <GapNote gap={gap} me={me} price={price} monthly={monthly} deal={deal} stay={stay} />
  return (
    <ButtonRow note={note}>
      {canBuy && yes ? yes : <BuyButton ref={buy} primary={!even} lacking={gap ? `${money(gap.short)} short` : lacking} disabled={busy} onClick={onBuy}>{label}</BuyButton>}
      {gap && <BorrowRest gap={gap} state={state} me={me} act={act} busy={busy} />}
      {children}
    </ButtonRow>
  )
}
