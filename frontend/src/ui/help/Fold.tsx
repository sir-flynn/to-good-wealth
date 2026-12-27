import type { ReactNode } from 'react'
import { Icon } from '../common/Icon'
import styles from './Fold.module.css'

/** A heading that opens what is under it. */
export function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className={styles.fold}>
      <summary className={styles.title}>{title}<Icon name="down" size={16} weight={10} /></summary>
      <div className={styles.content}>{children}</div>
    </details>
  )
}
