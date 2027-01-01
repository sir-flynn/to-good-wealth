import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import { Button } from '../ui/common/Button'
import text from '../ui/common/text.module.css'
import { useLayout } from '../ui/useLayout'
import styles from './StartBar.module.css'
import { startAdvice } from './starting'
import { sendHeldChoices } from './useDraft'

interface Props { state: GameState; me: Player }

/** The one thing to do next: start the game or, for everybody but the host, say that you are ready. */
export const StartBar = ({ state, me }: Props) => (state.hostId === me.id ? <HostBar state={state} /> : <GuestBar state={state} me={me} />)

function HostBar({ state }: { state: GameState }) {
  const send = useGame((game) => game.send)
  const { may, words, without } = startAdvice(state)
  const roomy = useLayout() === 'laptop' // or a long name takes three lines, and the words above have it
  return (
    <div className={styles.bar}>
      <p id="start-hint" role="status" className={styles.hint}>{words}</p>
      <div className={styles.buttons}>
        {without && (
          <Button
            cue="ui-confirm"
            onClick={() => {
              sendHeldChoices()
              send({ type: 'start', without: without.ids })
            }}
          >
            {roomy ? `Start without ${without.name}` : <>Start without them<span className={text.hidden}>: {without.name}</span></>}
          </Button>
        )}
        <Button
          primary={may}
          cue="ui-confirm"
          className={styles.main}
          aria-disabled={!may || undefined}
          aria-describedby={words ? 'start-hint' : undefined}
          onClick={() => {
            sendHeldChoices()
            send({ type: 'start' })
          }}
        >
          Start the game
        </Button>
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
      <p role="status" className={styles.hint}>{ready ? waiting : <span className={styles.spare}>Choose a dream and a piece, then say you are ready.</span>}</p>
      <div className={styles.buttons}>
        <Button
          primary={!ready}
          cue={ready ? 'ui-cancel' : 'ui-confirm'}
          className={styles.main}
          onClick={() => {
            sendHeldChoices()
            send({ type: 'setReady', ready: !ready })
          }}
        >
          {ready ? 'Not ready yet' : "I'm ready"}
        </Button>
      </div>
    </div>
  )
}
