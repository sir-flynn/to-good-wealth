import { useState, type ReactNode } from 'react'
import type { Card, Holding } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { offerValue, shareProfit } from '../logic/offers'
import { stepFor } from '../logic/shares'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; holding: Holding; children: ReactNode }

export function SellShares({ card, holding, act, busy, children }: Props) {
  const [wanted, setWanted] = useState(holding.qty)
  const qty = Math.min(wanted, holding.qty)
  const profit = shareProfit(card, holding, qty)
  return (
    <>
      <p className={text.quiet}>
        You paid {money(holding.price)} a share.{' '}
        {profit === 0 ? 'You would break even.' : `${profit > 0 ? 'Profit' : 'Loss'} ${money(Math.abs(profit))}.`}
      </p>
      <QuantityStepper label="Shares to sell" value={qty} max={holding.qty} step={stepFor(holding.qty)} onChange={setWanted} />
      <ButtonRow>
        <Button primary cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'sell', holdingId: holding.id, qty })}>
          Sell for {money(offerValue(card, holding, qty))}
        </Button>
        {children}
      </ButtonRow>
    </>
  )
}
