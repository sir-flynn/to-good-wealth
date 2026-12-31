import { audio } from '../../audio'
import type { GameState } from '../../net/protocol'
import { rowClock } from '../logic/rows'
import type { OpenPanel } from '../panels'
import { Pennant } from './Pennant'
import styles from './RowLine.module.css'

/** Always in view while it lasts: the contract that is on offer, or the trouble that came of it. Tapping it says who signed. The box around it is
 * there even when it is empty, or what appears in it would not be read out. */
export function RowLine({ state: { row }, open }: { state: GameState; open: OpenPanel }) {
  return (
    <div aria-live="polite">
      {row && (
        <button
          type="button"
          className={`${styles.line} ${row.phase === 'papers' ? styles.papers : ''}`}
          aria-haspopup="dialog"
          onClick={() => {
            audio.play('ui-click')
            open('row')
          }}
        >
          <Pennant country={row.here} />
          <strong className={styles.title}>{row.title}</strong>
          <span className={styles.clock}>{rowClock(row)}</span>
        </button>
      )}
    </div>
  )
}
