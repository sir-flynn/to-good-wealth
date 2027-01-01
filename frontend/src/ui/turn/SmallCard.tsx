import type { ReactNode } from 'react'
import styles from './SmallCard.module.css'

interface Props {
  title: string
  /** An `Emblem`, where there is room for it. */
  emblem?: ReactNode
  /** The colour of whoever it is about, at its foot. `Waiting` goes on from there. */
  colour?: string
  children?: ReactNode
}

/** What somebody else is at, on paper beside the board. It asks for nothing, so it is never as large as a card that does. */
export const SmallCard = ({ title, emblem, colour, children }: Props) => (
  <div className={styles.card} data-on="paper" data-paper="">
    <div className={styles.inside} data-part>
      {emblem && <div className={styles.emblem} aria-hidden="true">{emblem}</div>}
      <div className={styles.told}>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </div>
    </div>
    {colour && <span className={styles.foot} style={{ background: colour }} />}
  </div>
)
