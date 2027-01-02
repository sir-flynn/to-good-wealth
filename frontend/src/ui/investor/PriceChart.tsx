import type { CSSProperties } from 'react'
import { money } from '../../net/money'
import text from '../common/text.module.css'
import { paidWords } from './pages'
import styles from './PriceChart.module.css'

const MANY = 5 // bars, past which they stand closer together
const LOW = 0.45 // of the height, under which the words stand over their line and not below it

/** What a share cost at each report, from the first to today's, against what this player paid for theirs. */
export function PriceChart({ prices, paid }: { prices: number[]; paid?: number }) {
  const most = Math.max(1, paid ?? 0, ...prices)
  const line = (paid ?? 0) / most
  return (
    <>
      <p className={text.hidden}>{prices.length > 1 ? `The price at each report: ${prices.map(money).join(', ')}.` : ''}{paid !== undefined && ` You paid ${paidWords(paid)}.`}</p>
      <div className={`${styles.chart} ${prices.length > MANY ? styles.many : ''}`} aria-hidden="true">
        <ol className={styles.bars}>
          {prices.map((price, i) => <li key={i}><span>{money(price)}</span><i style={{ '--share': price / most } as CSSProperties} /></li>)}
        </ol>
        {paid !== undefined && (
          <p className={`${styles.paid} ${line < LOW ? styles.over : ''}`} style={{ '--share': line } as CSSProperties}><span>You paid <span>{paidWords(paid)}</span></span></p>
        )}
      </div>
    </>
  )
}

/** The same, small enough to stand beside a name. */
export function SmallChart({ prices }: { prices: number[] }) {
  const most = Math.max(1, ...prices)
  return <span className={styles.small} aria-hidden="true">{prices.map((price, i) => <i key={i} style={{ height: `${(price / most) * 100}%` }} />)}</span>
}

const PLAIN = [35, 50, 42, 68, 100]

/** Shares from a card, whose company publishes nothing to draw. */
export const Certificate = () => <span className={`${styles.small} ${styles.plain}`} aria-hidden="true">{PLAIN.map((high) => <i key={high} style={{ height: `${high}%` }} />)}</span>
