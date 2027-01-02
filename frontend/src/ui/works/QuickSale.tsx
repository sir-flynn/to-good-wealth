import { useState } from 'react'
import { money } from '../../net/money'
import type { GameState, Holding, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { quickSale } from '../logic/gains'
import { mayFindBuyer, saleFacts } from '../logic/owning'
import { stepFor } from '../logic/shares'
import { SaleNote } from '../tax/SaleNote'

interface Props { holding: Holding; state: GameState; me: Player; busy: boolean; onSell: (count: number, brings: number) => void }

/** Selling at once, without waiting for a buyer. Shares go in any number, everything else whole. */
export function QuickSale({ holding, state, me, busy, onSell }: Props) {
  const { kind, qty } = holding
  const [wanted, setWanted] = useState(qty)
  const count = kind === 'shares' ? Math.min(wanted, qty) : qty
  const sale = quickSale(holding, count, me.taxes)
  return (
    <>
      {saleFacts(state, me, holding, count).map((fact) => <p key={fact} className={text.quiet}>{fact}</p>)}
      {me.taxes && <SaleNote sale={sale} abroad={me.taxes.abroad} />}
      {mayFindBuyer(holding) && <p className={text.quiet}>If you can wait, a buyer may turn up and pay more.</p>}
      {kind === 'shares' && qty > 1 && <QuantityStepper label="Shares to sell" value={count} max={qty} step={stepFor(qty)} onChange={setWanted} />}
      <Button cue="ui-confirm" disabled={busy} onClick={() => onSell(count, sale.net)}>Sell for {money(sale.net)}</Button>
    </>
  )
}
