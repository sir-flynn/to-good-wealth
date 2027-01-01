import { useState, type ReactNode } from 'react'
import type { Card, Holding } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import { offerValue, shareProfit } from '../logic/offers'
import { stepFor } from '../logic/shares'
import type { ActionSender } from '../turn/useAction'
import styles from './Shares.module.css'

interface Props extends ActionSender { card: Card; holding: Holding; children: ReactNode }

export function SellShares({ card, holding, act, busy, children }: Props) {
  const [wanted, setWanted] = useState(holding.qty)
  const qty = Math.min(wanted, holding.qty)
  const profit = shareProfit(card, holding, qty)
  return (
    <div className={styles.trade}>
      <p className={styles.outcome}>
        You paid {money(holding.price)} a share.{' '}
        {profit === 0 ? 'You would break even.' : `${profit > 0 ? 'Profit' : 'Loss'} ${money(Math.abs(profit))}.`}
      </p>
      <QuantityStepper label="Shares to sell" value={qty} max={holding.qty} step={stepFor(holding.qty)} onChange={setWanted} />
      <div className={styles.choices}>
        <Button cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'sell', holdingId: holding.id, qty })}>Sell {qty.toLocaleString('en-GB')} for {money(offerValue(card, holding, qty))}</Button>
        {children}
      </div>
    </div>
  )
}
