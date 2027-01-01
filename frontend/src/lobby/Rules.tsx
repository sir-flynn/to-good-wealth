import { HelpButton } from '../ui/help/HelpButton'
import styles from './Introduction.module.css'

/** The rules, beside the introduction: a booklet, and its name. */
export const Rules = () => (
  <div className={styles.rules}>
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="M4 3h16v18H4z M8 3v18" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M11 7h6v2h-6z" fill="currentColor" /></svg>
    <HelpButton className={styles.way} />
  </div>
)
