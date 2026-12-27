import type { GameState } from '../../net/protocol'
import { Swatch } from '../players/Swatch'
import styles from './TurnBanner.module.css'

interface Props { state: GameState; myId: string; moving: boolean }

/** Whose turn it is, for as long as it is somebody else's. Without it, their card looks like one of the player's own. */
export function TurnBanner({ state, myId, moving }: Props) {
  const id = moving && state.lastRoll ? state.lastRoll.playerId : state.turnId
  const player = state.players.find((p) => p.id === id)
  if (!player || player.id === myId) return null
  return (
    <p className={styles.banner}>
      <Swatch colour={player.colour} />
      <span className={styles.name}>{player.name}'s turn</span>
    </p>
  )
}
