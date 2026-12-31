import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import styles from './StartBar.module.css'
import { MOST_PLAYERS, startAdvice } from './starting'
import { sendHeldChoices } from './useDraft'

interface Props { state: GameState; me: Player }

/** The one thing to do next: start the game or, for everybody but the host, say that you are ready. */
export const StartBar = ({ state, me }: Props) => (state.hostId === me.id ? <HostBar state={state} /> : <GuestBar state={state} me={me} />)

function HostBar({ state }: { state: GameState }) {
  const send = useGame((game) => game.send)
  const { may, words, without } = startAdvice(state)
  return (
    <div className={styles.bar}>
      <p id="start-hint" role="status" className={`${styles.hint} ${without ? styles.said : ''}`}>{words}</p>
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
        {without && (
          <button
            type="button"
            className={`button ${styles.without}`}
            onClick={() => {
              audio.play('ui-confirm')
              sendHeldChoices()
              send({ type: 'start', without: without.ids })
            }}
          >
            Start without {without.name}
          </button>
        )}
        <button
          type="button"
          className="button button-primary"
          disabled={!may}
          aria-describedby={words ? 'start-hint' : undefined}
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

function GuestBar({ state, me }: Props) {
  const send = useGame((game) => game.send)
  const host = state.players.find((player) => player.id === state.hostId)
  const ready = Boolean(me.ready)
  const waiting = host?.connected
    ? `Waiting for ${host.name} to start the game.`
    : `Waiting for ${host?.name ?? 'the host'} to reconnect. If they don't, someone else becomes host.`
  return (
    <div className={styles.bar}>
      <p role="status" className={styles.waiting}>{ready && waiting}</p>
      <div className={styles.buttons}>
        <button
          type="button"
          className={`button ${ready ? '' : 'button-primary'}`}
          onClick={() => {
            audio.play(ready ? 'ui-cancel' : 'ui-confirm')
            sendHeldChoices()
            send({ type: 'setReady', ready: !ready })
          }}
        >
          {ready ? 'Not ready yet' : "I'm ready"}
        </button>
      </div>
    </div>
  )
}
