import type { GameState } from '../../net/protocol'
import { isTitledLong, PlayerChip } from './PlayerChip'
import styles from './PlayersStrip.module.css'

const CHIP_WIDTH = 192
const WIDER = 58 // for a name with a title

export function PlayersStrip({ state, myId }: { state: GameState; myId: string }) {
  return (
    <ul className={styles.strip} style={{ width: state.players.length * CHIP_WIDTH + state.players.filter(isTitledLong).length * WIDER }} aria-label="Players">
      {state.players.map((player) => <PlayerChip key={player.id} player={player} state={state} myId={myId} />)}
    </ul>
  )
}
