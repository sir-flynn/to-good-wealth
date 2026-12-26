import { useState, type ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { maxShares, stepFor } from '../logic/shares'
import type { ActionSender } from '../turn/useAction'
import { BorrowOffer } from './BorrowOffer'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode }

export function ShareBuy({ card, state, me, act, busy, children }: Props) {
  const price = card.price ?? 0
  const max = maxShares(me.cash, price)
  const [wanted, setWanted] = useState(() => Math.max(1, Math.floor(max / 2)))
  const qty = Math.min(wanted, max)

  if (max === 0) return <BorrowOffer price={price} state={state} me={me} act={act} busy={busy}>{children}</BorrowOffer>
  const dividend = (card.cashflow ?? 0) * qty
  return (
    <>
      <QuantityStepper label="Shares to buy" value={qty} max={max} step={stepFor(max)} onChange={setWanted} />
      <p className={text.quiet}>
        Leaves you {money(me.cash - qty * price)} in cash{dividend > 0 && `, pays ${money(dividend)} a month`}.
      </p>
      <ButtonRow>
        <Button primary disabled={busy} onClick={() => act({ type: 'buy', qty })}>
          Buy for {money(qty * price)}
        </Button>
        {children}
      </ButtonRow>
    </>
  )
}
