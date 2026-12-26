import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { hardshipOf } from '../logic/hardship'
import styles from './HardshipNote.module.css'

/** Explains a loan or a fresh start that nobody chose. */
export function HardshipNote({ state, myId }: { state: GameState; myId: string }) {
  const hardship = hardshipOf(state, myId)
  if (!hardship) return null
  return (
    <div className={styles.note}>
      <p className={text.note}>{hardship.title}</p>
      {hardship.lines.map((line) => <p key={line} className={text.quiet}>{line}</p>)}
    </div>
  )
}
