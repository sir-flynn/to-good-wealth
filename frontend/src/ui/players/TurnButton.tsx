import type { GameState } from '../../net/protocol'
import { audio } from '../../audio'
import { useSettings } from '../../settings/store'
import { Icon } from '../common/Icon'
import type { OpenPanel } from '../panels'
import { Swatch } from './Swatch'
import { RaceBars } from './RaceBars'
import styles from './TurnButton.module.css'

interface Props { state: GameState; myId: string; open: OpenPanel }

/** Whose turn it is, for phones. Tapping it shows everyone and what has happened. */
export function TurnButton({ state, myId, open }: Props) {
  const still = useSettings((s) => s.reducedMotion)
  const player = state.players.find((p) => p.id === state.turnId)
  const mine = player?.id === myId
  return (
    <button
      type="button"
      className={`${styles.button} ${mine ? styles.mine : ''}`}
      aria-haspopup="dialog"
      aria-label={`${mine ? 'Your turn' : `${player?.name}'s turn`}, ${state.players.length} players`}
      onClick={() => {
        audio.play('ui-click')
        open('table')
      }}
    >
      <span key={state.turnId} className={`${styles.whose} ${still ? '' : styles.passing}`}>
        <Icon name="play" size={14} weight={14} />
        <Swatch colour={player?.colour ?? 'transparent'} edged />
        <span className={styles.words}>{mine ? 'Your turn' : <><span className={styles.name}>{player?.name}</span>'s turn</>}</span>
      </span>
      <RaceBars state={state} />
    </button>
  )
}
