import type { ReactNode } from 'react'
import styles from './ButtonRow.module.css'

/** The choices that finish a step, side by side where their words allow, and in view however far the rest has scrolled. */
export function ButtonRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>
}
