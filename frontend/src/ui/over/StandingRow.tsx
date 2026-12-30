import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import text from '../common/text.module.css'
import { dreamOf, grindProgress, towardsDream } from '../logic/progress'
import { scoreLine } from '../logic/fame'
import { scoreOf } from '../logic/standings'
import { plural } from '../logic/words'
import { Swatch } from '../players/Swatch'
import styles from './WinScreen.module.css'

function result(player: Player, state: GameState): string {
  const score = scoreOf(state, player.id)
  if (score) return scoreLine(score, state, player)
  const stamps = plural(player.stamps.length, 'stamp')
  const dream = dreamOf(state, player)
  if (player.id === state.winnerId) return `Won with ${stamps}`
  if (player.ring === 'inner') return `Still in The Grind, ${Math.floor(grindProgress(player) * 100)}% of the way out`
  return `${shortMoney(towardsDream(player))}${dream ? ` of ${shortMoney(priceNow(dream))}` : ''} and ${stamps}`
}

export function StandingRow({ player, state }: { player: Player; state: GameState }) {
  return (
    <li className={styles.standing}>
      <Swatch colour={player.colour} />
      <span>
        <strong>{player.name}{scoreOf(state, player.id) && `, ${scoreOf(state, player.id)?.total} points`}</strong>
        <span className={text.quiet}>{result(player, state)}</span>
      </span>
    </li>
  )
}
