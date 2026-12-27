import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { Icon } from '../common/Icon'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { stampCount, stampWords } from '../logic/dreamRoute'
import { raceOf } from '../logic/progress'
import { playerStatus } from '../logic/status'
import styles from './PlayerChip.module.css'
import { Swatch } from './Swatch'

interface Props { player: Player; state: GameState; myId: string }

function Tag({ player, myId }: Omit<Props, 'state'>) {
  const tag = player.id === myId ? 'you' : player.bot ? 'bot' : null
  return tag && <span className={text.hidden}> ({tag})</span>
}

export function PlayerChip({ player, state, myId }: Props) {
  const active = player.id === state.turnId
  const race = raceOf(state, player)
  return (
    <li className={`${styles.chip} ${active ? styles.active : ''}`} aria-current={active || undefined}>
      <span className={styles.line}>
        <Swatch colour={player.colour} />
        <span className={styles.name}>{player.name}<Tag player={player} myId={myId} /></span>
        <span className={styles.cash}>{shortMoney(player.cash)}</span>
      </span>
      <span className={styles.line}>
        <span className={styles.status}>{playerStatus(player, state, myId)}</span>
        <span className={styles.stamps} title={`${stampWords(state, player)} in the passport`}>
          <span aria-hidden="true">{stampCount(state, player)}</span>
          <Icon name="passport" size={16} weight={8} />
          <span className={text.hidden}>{stampWords(state, player)}</span>
        </span>
      </span>
      <span className={styles.race} title={`${race.label}: ${Math.floor(race.value * 100)}%`}>
        <ProgressBar {...race} colour={player.colour} />
      </span>
    </li>
  )
}
