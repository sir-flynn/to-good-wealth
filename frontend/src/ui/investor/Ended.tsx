import type { Ending } from '../../net/protocol'
import { endingHeadline, hindsight } from '../logic/investing'
import styles from './Page.module.css'

/** How the story of a company ended, and what that meant for this player. */
export const Ended = ({ ending, myId }: { ending: Ending; myId: string }) => (
  <article className={styles.page} aria-label={ending.name}>
    <div className={`${styles.told} ${styles.ended}`}>
      <header className={styles.header}><h2>{ending.name}</h2></header>
      <p className={styles.headline}>{endingHeadline(ending)}</p>
      <div>
        <p className={styles.headline}>{ending.title}</p>
        <p>{ending.body}</p>
      </div>
      {hindsight(ending, myId).map((line) => <p key={line}>{line}</p>)}
    </div>
  </article>
)
