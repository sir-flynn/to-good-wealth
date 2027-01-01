import { audio } from '../audio'
import { openReel } from '../reel/door'
import styles from './Introduction.module.css'

const fetchAhead = () => { import('../reel/Reel').catch(() => {}) } // pressing it asks again, and says if that fails too

/** The way into the reel, for somebody who has just arrived: quieter than the way into a game. */
export function Introduction() {
  return (
    <button
      type="button"
      className={styles.watch}
      onPointerEnter={fetchAhead}
      onFocus={fetchAhead}
      onClick={({ detail }) => {
        if (detail > 1) return // the rest of a double click on whatever stood here before
        audio.play('camera-move')
        openReel()
      }}
    >
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="M2 4h20v16H2z" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M10 8l7 4-7 4z" fill="currentColor" /></svg>
      <span>Watch the introduction</span>
    </button>
  )
}
