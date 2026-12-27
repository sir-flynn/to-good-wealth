import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { SheetLine } from '../logic/balanceSheet'
import styles from './Lines.module.css'

/** A figure with what it is for, a detail under it if there is one, and perhaps something to do about it. */
export function Line({ label, detail, value, children }: Omit<SheetLine, 'id'> & { children?: ReactNode }) {
  return (
    <li className={styles.line}>
      <p className={styles.main}><span>{label}</span><span className={styles.amount}>{money(value)}</span></p>
      {detail && <p className={styles.detail}>{detail}</p>}
      {children}
    </li>
  )
}

interface Props { lines: SheetLine[]; /** Lets a long list run in two columns. */ many?: boolean }

export const Lines = ({ lines, many }: Props) => (
  <ul className={many ? styles.many : undefined}>{lines.map(({ id, ...line }) => <Line key={id} {...line} />)}</ul>
)

export const Total = ({ label, value }: { label: string; value: number }) => (
  <p className={styles.total}><span>{label}</span><span className={styles.amount}>{money(value)}</span></p>
)
