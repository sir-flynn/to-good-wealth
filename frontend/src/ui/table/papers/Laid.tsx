import type { ReactNode } from 'react'
import styles from './Laid.module.css'

interface Props { /** The paper itself: an `article`. */ children: ReactNode; /** Said on a slip of its own above it, for what has just been found out. */ above?: ReactNode; /** The same below it. */ below?: ReactNode; /** What can be done, on the table and not on the paper. */ answers?: ReactNode; /** No wider than a bill. */ narrow?: boolean }

/** A paper that is not a card: a bill, a pay slip or a letter. It lies on the table with the answers under it, or beside it on a phone on its side. */
export const Laid = ({ children, above, below, answers, narrow }: Props) => (
  <div className={`${styles.laid} ${narrow ? styles.narrow : ''}`} data-paper="">
    {above && <div className={styles.slip} data-part data-on="paper">{above}</div>}
    {children}
    {(below || answers) && (
      <div className={styles.under}>
        {below && <div className={styles.slip} data-part data-on="paper">{below}</div>}
        {answers && <div className={styles.answers} data-part data-on="dusk">{answers}</div>}
      </div>
    )}
  </div>
)
