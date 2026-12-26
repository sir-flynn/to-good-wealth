import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { playerStatus } from '../logic/status'
import { plural } from '../logic/words'
import styles from './PlayerChip.module.css'
import { Swatch } from './Swatch'

interface Props { player: Player; state: GameState; myId: string }

function Tag({ player, myId }: Omit<Props, 'state'>) {
  const tag = player.id === myId ? 'you' : player.bot ? 'bot' : null
  return tag && <span className={text.hidden}> ({tag})</span>
}

export function PlayerChip({ player, state, myId }: Props) {
  const active = player.id === state.turnId
  return (
    <li className={`${styles.chip} ${active ? styles.active : ''}`} aria-current={active || undefined}>
      <span className={styles.line}>
        <Swatch colour={player.colour} />
        <span className={styles.name}>{player.name}<Tag player={player} myId={myId} /></span>
        <span className={styles.cash}>{shortMoney(player.cash)}</span>
      </span>
      <span className={styles.line}>
        <span className={styles.status}>{playerStatus(player, state, myId)}</span>
        <span className={styles.stamps} title={plural(player.stamps.length, 'passport stamp')}>
          <span aria-hidden="true">{player.stamps.length}</span>
          <Icon name="passport" size={16} weight={8} />
          <span className={text.hidden}>{plural(player.stamps.length, 'stamp')}</span>
        </span>
      </span>
    </li>
  )
}
