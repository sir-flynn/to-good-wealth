import type { ReactNode } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { askingCost } from '../logic/credit'
import { borrowLimit, monthlyPayment, shortfall } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import styles from './BorrowOffer.module.css'

interface Props extends ActionSender { price: number; state: GameState; me: Player; children: ReactNode }

function refusal(me: Player): string {
  if (me.ring === 'outer') return 'There are no loans in The Good Life.'
  const limit = borrowLimit(me)
  return limit > 0 ? `The bank will only lend you ${money(limit)}.` : 'The bank will not lend you more at the moment.'
}

/** Shown in place of a buy button the player cannot afford. */
export function BorrowOffer({ price, state, me, act, busy, children }: Props) {
  const gap = shortfall(price, me, state)
  if (!gap) return null
  return (
    <>
      <div>
        <p className={text.note}>You are {money(gap.short)} short.</p>
        {!gap.canBorrow && <p className={text.quiet}>{refusal(me)}</p>}
        {gap.canBorrow && (me.credit?.cooling ?? 0) > 0 && <p className={text.quiet}>{askingCost(me)}</p>}
      </div>
      <ButtonRow>
        {gap.canBorrow && (
          <Button disabled={busy} onClick={() => act({ type: 'borrow', amount: gap.borrow })}>
            <span>
              Borrow {money(gap.borrow)} <span className={styles.monthly}>for {money(monthlyPayment(me, gap.borrow))} a month</span>
            </span>
          </Button>
        )}
        {children}
      </ButtonRow>
    </>
  )
}
