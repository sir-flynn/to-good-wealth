import type { GameState, Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { finishersOf } from '../logic/finale'
import { Swatch } from '../players/Swatch'
import { Story } from './Story'
import styles from './WinScreen.module.css'

interface Props { player: Player; state: GameState; myId: string }

/** Where somebody finished, which opens to the story of their game. */
export function StandingRow({ player, state, myId }: Props) {
  const finisher = finishersOf(state).find(({ placing }) => placing.playerId === player.id)
  const mine = player.id === myId
  if (!finisher) return <li className={styles.standing}><Swatch colour={player.colour} /><strong>{player.name}</strong></li>
  return (
    <li>
      <details className={styles.finisher}>
        <summary>
          <span className={styles.place}>{finisher.placing.place}</span>
          <Swatch colour={player.colour} />
          <strong>{player.name}{mine && ' (you)'}</strong>
          <span className={text.figure}>{finisher.score.total}</span>
          <Icon name="down" size={16} weight={10} />
        </summary>
        <div><Story finisher={finisher} mine={mine} colour={player.colour} /></div>
      </details>
    </li>
  )
}
