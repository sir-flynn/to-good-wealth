import type { GameState } from '../../net/protocol'
import { PauseButton } from '../pause/PauseButton'
import { LeaveButton } from './LeaveButton'
import styles from './TableChoices.module.css'

/** Stopping for a while, or for good. */
export function TableChoices({ state, myId, onClose }: { state: GameState; myId: string; onClose: () => void }) {
  return (
    <div className={styles.choices}>
      <PauseButton state={state} myId={myId} onAsked={onClose} />
      <LeaveButton />
    </div>
  )
}
