import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { useSettings } from '../../settings/store'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { stampCount, stampWords } from '../logic/dreamRoute'
import { scoreOf } from '../logic/standings'
import { playerStatus } from '../logic/status'
import { CourseBar } from '../race/CourseBar'
import styles from './PlayerChip.module.css'
import { Swatch } from './Swatch'

interface Props { player: Player; state: GameState; myId: string }

function Tag({ player, myId }: Omit<Props, 'state'>) {
  const tag = player.id === myId ? 'you' : player.bot ? 'bot' : null
  return tag && <span className={text.hidden}> ({tag})</span>
}

export function PlayerChip({ player, state, myId }: Props) {
  const active = player.id === state.turnId
  const still = useSettings((s) => s.reducedMotion)
  const look = [styles.chip, active && styles.active, active && player.id === myId && styles.mine, active && !still && styles.passing]
  const score = scoreOf(state, player.id) // there is none once the table plays on after the end
  return (
    <li className={look.filter(Boolean).join(' ')} aria-current={active || undefined}>
      <span className={styles.line}>
        <Swatch colour={player.colour} edged={active} />
        <span className={styles.name}>{player.name}<Tag player={player} myId={myId} /></span>
        <span className={styles.cash}>{shortMoney(player.cash)}</span>
      </span>
      <span className={styles.line}>
        {active && <Icon name="play" size={13} weight={14} />}
        <span className={styles.status}>{playerStatus(player, state, myId)}</span>
        <span className={styles.stamps} title={`${stampWords(state, player)} in the passport`}>
          <span aria-hidden="true">{stampCount(state, player)}</span>
          <Icon name="passport" size={16} weight={8} />
          <span className={text.hidden}>{stampWords(state, player)}</span>
        </span>
      </span>
      {score && (
        <span className={styles.race} title={state.race && `${score.total} points. The flag is at ${state.race.flag}`}>
          <CourseBar state={state} player={player} />
          <span className={styles.points}>{score.total}<span className={text.hidden}> points</span></span>
        </span>
      )}
    </li>
  )
}
