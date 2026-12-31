import type { GameState } from '../../net/protocol'
import { PauseButton } from '../pause/PauseButton'
import { BedButton } from './BedButton'
import { LeaveButton } from './LeaveButton'
import styles from './TableChoices.module.css'

/** Stopping for a while, for the night or for good. */
export function TableChoices({ state, myId, onClose }: { state: GameState; myId: string; onClose: () => void }) {
  return (
    <div className={styles.choices}>
      <PauseButton state={state} myId={myId} onAsked={onClose} />
      <BedButton state={state} myId={myId} />
      <LeaveButton />
    </div>
  )
}
