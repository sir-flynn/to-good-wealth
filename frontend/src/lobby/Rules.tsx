import { audio } from '../audio'
import styles from './Introduction.module.css'

/** The rules, beside the introduction: a booklet, and its name. The sheet itself is opened by the page, as it would take on the letters of this paper. */
export const Rules = ({ onOpen }: { onOpen: () => void }) => (
  <button
    type="button"
    className={styles.way}
    aria-haspopup="dialog"
    onClick={() => {
      audio.play('ui-click')
      onOpen()
    }}
  >
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="M4 3h16v18H4z M8 3v18" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M11 7h6v2h-6z" fill="currentColor" /></svg>
    <span>How to play</span>
  </button>
)
