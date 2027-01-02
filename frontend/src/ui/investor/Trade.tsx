import { type ReactNode, useState } from 'react'
import { money } from '../../net/money'
import type { Abroad, SaleTax } from '../../net/protocol'
import { Button } from '../common/Button'
import { QuantityStepper } from '../common/QuantityStepper'
import text from '../common/text.module.css'
import { stepFor } from '../logic/shares'
import { SaleNote } from '../tax/SaleNote'
import styles from './Trade.module.css'

interface Props {
  verb: 'Buy' | 'Sell'
  name: string
  price: number
  max: number
  start: number
  busy: boolean
  onTrade: (qty: number, brings: number) => void
  saleOf?: (qty: number) => SaleTax | undefined
  abroad?: Abroad
  /** What this many would change, for shares that do more than stand at a price. */
  about?: (qty: number) => ReactNode
}

/** How many, and the button that does it. It is named after the company too, for whoever hears it by itself. */
export function Trade({ verb, name, price, max, start, busy, onTrade, saleOf, abroad, about }: Props) {
  const [wanted, setWanted] = useState(start)
  const qty = Math.min(wanted, max)
  const sale = saleOf?.(qty)
  const sum = sale?.net ?? qty * price
  return (
    <div className={styles.trade}>
      {about?.(qty)}
      <div className={styles.row}>
        <QuantityStepper label={`${name} shares to ${verb.toLowerCase()}`} value={qty} max={max} step={stepFor(max)} onChange={setWanted} />
        <Button className={styles.go} disabled={busy} onClick={() => onTrade(qty, sum)}>
          <span>{verb} {qty.toLocaleString('en-GB')}<span className={text.hidden}> {name}</span> <span className={text.whole}>for {money(sum)}</span></span>
        </Button>
      </div>
      {sale && <div className={styles.tax}><SaleNote sale={sale} abroad={abroad} /></div>}
    </div>
  )
}
