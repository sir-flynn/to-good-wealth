import type { GameState } from '../../net/protocol'
import styles from './Log.module.css'
import { Swatch } from './Swatch'

/** What has happened, newest first. */
export function Log({ state, limit }: { state: GameState; limit?: number }) {
  const entries = state.log.slice(limit ? -limit : 0).reverse()
  return (
    <ol className={styles.log}>
      {entries.map(({ seq, playerId, text }) => (
        <li key={seq}>
          <Swatch colour={state.players.find((p) => p.id === playerId)?.colour ?? 'transparent'} />
          <span>{text}</span>
        </li>
      ))}
    </ol>
  )
}
