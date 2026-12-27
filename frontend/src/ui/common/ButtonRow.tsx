import type { ReactNode } from 'react'
import styles from './ButtonRow.module.css'

interface Props { children: ReactNode; /** Why the choices are what they are, kept in view with them. */ note?: ReactNode }

/** The choices that finish a step, side by side where their words allow, and in view however far the rest has scrolled. */
export function ButtonRow({ children, note }: Props) {
  return <div className={styles.row}>{note && <p className={styles.note}>{note}</p>}{children}</div>
}
