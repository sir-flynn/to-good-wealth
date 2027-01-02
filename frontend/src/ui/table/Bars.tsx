import styles from './Bars.module.css'

export interface Bar {
  label: string
  value: string
  amount: number
  /** The part at the start that somebody else pays, with words of its own. What is left is this player's, in lamplight. */
  lent?: { amount: number; words: string }
}

/** Two sums held against each other on one scale. The figures are read, and the bars are only to be seen. */
export function Bars({ bars }: { bars: Bar[] }) {
  const most = Math.max(1, ...bars.map(({ amount }) => amount))
  return (
    <dl className={styles.bars}>
      {bars.map(({ label, value, amount, lent }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
          <dd className={`${styles.bar} ${lent ? styles.split : ''}`} style={{ width: `${(amount / most) * 100}%` }}>
            {lent && <span className={styles.lent} style={{ width: `${Math.min(100, (lent.amount / Math.max(1, amount)) * 100)}%` }}>{lent.words}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
