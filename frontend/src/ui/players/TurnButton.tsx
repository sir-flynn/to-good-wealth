import type { GameState } from '../../net/protocol'
import { audio } from '../../audio'
import type { OpenPanel } from '../panels'
import { Swatch } from './Swatch'
import styles from './TurnButton.module.css'

interface Props { state: GameState; myId: string; open: OpenPanel }

/** Whose turn it is, for phones. Tapping it shows everyone and what has happened. */
export function TurnButton({ state, myId, open }: Props) {
  const player = state.players.find((p) => p.id === state.turnId)
  return (
    <button
      type="button"
      className={styles.button}
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        open('table')
      }}
    >
      <Swatch colour={player?.colour ?? 'transparent'} />
      <span className={styles.name}>{player?.id === myId ? 'Your turn' : `${player?.name}'s turn`}</span>
      <span className={styles.more}>{state.players.length} players</span>
    </button>
  )
}
