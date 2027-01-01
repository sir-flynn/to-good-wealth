import type { CSSProperties } from 'react'
import styles from './Fit.module.css'

/** A sum in Krona, as large as `most` and smaller where its line is too short for all of its digits. */
export const Fit = ({ most, className = '', children }: { most: number; className?: string; children: string }) => (
  <p className={`${styles.fit} ${className}`} style={{ '--most': `${most}px`, '--letters': children.length } as CSSProperties}><span>{children}</span></p>
)
