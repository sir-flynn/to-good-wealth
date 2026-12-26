import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import text from '../common/text.module.css'
import { dreamOf, grindProgress } from '../logic/progress'
import { plural } from '../logic/words'
import { Swatch } from '../players/Swatch'
import styles from './WinScreen.module.css'

function result(player: Player, state: GameState): string {
  const stamps = plural(player.stamps.length, 'stamp')
  const dream = dreamOf(state, player)
  if (player.id === state.winnerId) return `Won with ${stamps}`
  if (player.ring === 'inner') return `Still in The Grind, ${Math.floor(grindProgress(player) * 100)}% of the way out`
  return `${shortMoney(player.cash)}${dream ? ` of ${shortMoney(dream.price)}` : ''} and ${stamps}`
}

export function StandingRow({ player, state }: { player: Player; state: GameState }) {
  return (
    <li className={styles.standing}>
      <Swatch colour={player.colour} />
      <span>
        <strong>{player.name}</strong>
        <span className={text.quiet}>{result(player, state)}</span>
      </span>
    </li>
  )
}
