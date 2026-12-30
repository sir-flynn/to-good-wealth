import { needsReload } from './chip'
import { RELOAD_NOTE } from './copy'
import type { Quality } from './levels'
import styles from './Settings.module.css'

/** Under each level, where whoever chooses it is looking. There even when it says nothing, so that a screen reader reads it out when it does. */
export function ReloadNote({ level, chosen }: { level: Quality; chosen: boolean }) {
  return <p role="status" className={styles.reload}>{chosen && needsReload(level) && RELOAD_NOTE}</p>
}
