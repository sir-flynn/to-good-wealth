import type { Card } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'
import { pricePosition } from '../logic/shares'
import styles from './ShareFacts.module.css'

/** Shows whether today's price is low or high for this share, and whether it pays anything. */
export function ShareFacts({ card }: { card: Card }) {
  const { price = 0, low = price, high = price, cashflow = 0 } = card
  return (
    <div>
      <div className={styles.range} aria-hidden="true">
        <span style={{ left: `${pricePosition(price, low, high) * 100}%` }} />
      </div>
      <p className={text.quiet}>
        Usually {money(low)} to {money(high)}. {cashflow > 0 ? `Each share pays ${money(cashflow)} a month.` : 'Buy low, sell high.'} You can sell when a card for this company comes up again.
      </p>
    </div>
  )
}
