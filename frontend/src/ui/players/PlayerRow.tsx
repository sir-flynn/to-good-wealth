import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { cashProgress, dreamOf, grindProgress } from '../logic/progress'
import { playerStatus } from '../logic/status'
import { plural } from '../logic/words'
import styles from './PlayerRow.module.css'
import { Swatch } from './Swatch'

interface Props { player: Player; state: GameState; myId: string }

export function PlayerRow({ player, state, myId }: Props) {
  const dream = dreamOf(state, player)
  const outside = player.ring === 'outer' && dream
  const progress = player.fame ? player.fame.reputation / 100 : outside ? cashProgress(player, dream) : grindProgress(player)
  return (
    <li className={styles.row}>
      <p className={styles.line}>
        <Swatch colour={player.colour} />
        <strong>{player.name}{player.id === myId && ' (you)'}{player.bot && ' (bot)'}</strong>
        <span>{money(player.cash)}</span>
      </p>
      <p className={`${text.quiet} ${styles.about}`}>
        <span>{playerStatus(player, state, myId)}, {plural(player.stamps.length, 'stamp')}</span>
        {dream && <span>{dream.name}, {shortMoney(dream.price)}</span>}
      </p>
      <ProgressBar value={progress} label={player.fame ? 'Reputation' : outside ? 'Dream price in cash' : 'Expenses covered by passive income'} />
    </li>
  )
}
