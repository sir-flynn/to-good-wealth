import { useState, type ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { BorrowLink } from '../afford/BorrowLink'
import { Purchase } from '../afford/Purchase'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { bankOpen } from '../logic/loans'
import { paydayCost } from '../logic/runway'
import { maxShares, stepFor } from '../logic/shares'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode }

export function ShareBuy({ card, state, me, act, busy, children }: Props) {
  const price = card.price ?? 0
  const max = maxShares(me.cash, price)
  const [wanted, setWanted] = useState(() => Math.max(1, Math.floor(max / 2)))
  const qty = Math.min(wanted, max)

  if (max === 0) return <Purchase price={price} label="Buy a share" onBuy={() => act({ type: 'buy', qty: 1 })} state={state} me={me} act={act} busy={busy}>{children}</Purchase>
  const dividend = (card.cashflow ?? 0) * qty
  const left = me.cash - qty * price
  const due = paydayCost(me, dividend)
  return (
    <>
      <QuantityStepper label="Shares to buy" value={qty} max={max} step={stepFor(max)} onChange={setWanted} />
      <p className={text.quiet}>
        Leaves you {money(left)} in cash{dividend > 0 && `, pays ${money(dividend)} a month`}{due > left && `, and payday takes ${money(due)}`}.
      </p>
      <ButtonRow>
        <Button primary disabled={busy} onClick={() => act({ type: 'buy', qty })}>
          Buy for {money(qty * price)}
        </Button>
        {bankOpen(state, me) && <BorrowLink me={me} busy={busy} />}
        {children}
      </ButtonRow>
    </>
  )
}
