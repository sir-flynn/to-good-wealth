import type { ReactNode } from 'react'
import type { PlaceCategory } from '../../net/protocol'
import { Mark, markOf } from '../passport/Mark'
import styles from './StampDue.module.css'

interface Props { category: PlaceCategory; /** It is in the passport, from today or from an earlier visit. */ there: boolean; words: string; /** What stands at the left of it. */ children: ReactNode }

/** The stamp that going somewhere brings: a frame to be filled until it is there, and then its ink. */
export const StampDue = ({ category, there, words, children }: Props) => (
  <div className={styles.line}>
    {children}
    <p className={styles.stamp} data-there={there || undefined}><span className={styles.ring}><Mark name={markOf({ name: '', category })} /></span>{words}</p>
  </div>
)
