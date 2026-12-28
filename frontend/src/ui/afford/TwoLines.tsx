import type { ReactNode } from 'react'
import styles from './TwoLines.module.css'

/** The words of a button, with what goes with them below. */
export const TwoLines = ({ children, detail }: { children: ReactNode; detail: ReactNode }) => (
  <span>{children}<span className={styles.detail}><span className={styles.pause}>, </span>{detail}</span></span>
)
