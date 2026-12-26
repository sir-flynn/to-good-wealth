import { audio } from '../audio'
import type { GameState } from '../net/protocol'
import { useGame } from '../net/store'
import styles from './StartBar.module.css'
import { sendHeldChoices } from './useDraft'

const FEWEST_PLAYERS = 2
export const MOST_PLAYERS = 6

/** What the host still needs to do, or who everyone else is waiting for. */
export function StartBar({ state, hosting }: { state: GameState; hosting: boolean }) {
  const send = useGame((game) => game.send)
  const enough = state.players.length >= FEWEST_PLAYERS

  if (!hosting) {
    const host = state.players.find((player) => player.id === state.hostId)
    return (
      <p role="status" className={styles.waiting}>
        {host?.connected
          ? `Waiting for ${host.name} to start the game.`
          : `Waiting for ${host?.name ?? 'the host'} to reconnect. If they don't, someone else becomes host.`}
      </p>
    )
  }
  return (
    <div className={styles.bar}>
      {!enough && <p id="start-hint" className={styles.hint}>Invite a friend or add a bot.</p>}
      <div className={styles.buttons}>
        {state.players.length < MOST_PLAYERS && (
          <button
            type="button"
            className="button"
            onClick={() => {
              audio.play('ui-click')
              send({ type: 'addBot' })
            }}
          >
            Add a bot
          </button>
        )}
        <button
          type="button"
          className="button button-primary"
          disabled={!enough}
          aria-describedby={enough ? undefined : 'start-hint'}
          onClick={() => {
            audio.play('ui-confirm')
            sendHeldChoices()
            send({ type: 'start' })
          }}
        >
          Start the game
        </button>
      </div>
    </div>
  )
}
