import { money } from '../../net/money'
import type { SheetLine } from '../logic/balanceSheet'
import styles from './Lines.module.css'

/** A figure with what it is for, and a detail under it if there is one. */
function Line({ label, detail, value }: Omit<SheetLine, 'id'>) {
  return (
    <li className={styles.line}>
      <p className={styles.main}><span>{label}</span><span className={styles.amount}>{money(value)}</span></p>
      {detail && <p className={styles.detail}>{detail}</p>}
    </li>
  )
}

export const Lines = ({ lines }: { lines: SheetLine[] }) => <ul>{lines.map(({ id, ...line }) => <Line key={id} {...line} />)}</ul>

export const Total = ({ label, value }: { label: string; value: number }) => (
  <p className={styles.total}><span>{label}</span><span className={styles.amount}>{money(value)}</span></p>
)
