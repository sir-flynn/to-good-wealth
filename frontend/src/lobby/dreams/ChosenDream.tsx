import type { Dream, Player } from '../../net/protocol'
import { dreamTerms } from '../../ui/logic/dreamTerms'
import { listOf } from '../../ui/logic/words'
import styles from './ChosenDream.module.css'
import { DreamPicture } from './DreamPicture'

const NBSP = '\u00a0'

interface Props { dream: Dream; others: Player[]; onSurprise: () => void }

/** Everything about the dream in view; it stays put while the pictures scroll beneath it. */
export function ChosenDream({ dream, others, onSurprise }: Props) {
  const sharing = others.filter((player) => player.dreamId === dream.id).map((player) => player.name)
  const { value, pay } = dreamTerms(dream)
  return (
    <div className={styles.chosen}>
      <div className={styles.picture}><DreamPicture dreamId={dream.id} /></div>
      <div className={styles.about} aria-live="polite">
        <h3 className={styles.name}>{dream.name}</h3>
        <p className={styles.place}>{dream.location}{sharing.length > 0 && `. ${listOf(sharing)} chose this too.`}</p>
        <p className={`${styles.blurb} ${dream.day ? styles.spare : ''}`}>{dream.blurb}</p>
        {dream.day && <p className={styles.blurb}>{dream.day}</p>}
        {dream.brings && <p className={styles.blurb}><strong>What it brings.</strong> {dream.brings}</p>}
      </div>
      <p className={styles.needs}><span className={styles.value}>{value}</span> {pay} and{NBSP}{dream.stamps}{NBSP}stamps</p>
      <button type="button" className={`button ${styles.surprise}`} onClick={onSurprise}>Pick one for me</button>
    </div>
  )
}
