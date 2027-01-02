import { type KeyboardEvent, type MouseEvent, useLayoutEffect, useRef } from 'react'
import { inviteLink } from '../net/invite'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import { Button } from '../ui/common/Button'
import text from '../ui/common/text.module.css'
import { useLayout } from '../ui/useLayout'
import styles from './StartBar.module.css'
import { guestAdvice, startAdvice } from './starting'
import { useAddBot } from './useAddBot'
import { useCopyInvite } from './useCopyInvite'
import { sendHeldChoices } from './useDraft'

const ONE_PRESS_MS = 500 // the second half of a double press

interface Props { state: GameState; me: Player }

/** The one thing to do next: start the game or, for everybody but the host, say that you are ready. */
export const StartBar = ({ state, me }: Props) => (state.hostId === me.id ? <HostBar state={state} /> : <GuestBar state={state} me={me} />)

function HostBar({ state }: { state: GameState }) {
  const send = useGame((game) => game.send)
  const { may, words, alone, without } = startAdvice(state)
  const { copied, copy } = useCopyInvite(state.code)
  const addBot = useAddBot(state.players.length)
  const added = useRef(-Infinity)
  const main = useRef<HTMLButtonElement>(null)
  const onCopy = useRef(false)
  const roomy = useLayout() === 'laptop' // or a long name takes three lines, and the words above have it

  // somebody has come by the link, and the button that copied it goes, with the keyboard on it
  useLayoutEffect(() => {
    if (!alone && onCopy.current) main.current?.focus()
    onCopy.current = false
  }, [alone])

  /** A double press adds one bot, and does not start the game either, which comes to the same place. */
  const pressOnce = (event: MouseEvent) => { if (performance.now() - added.current < ONE_PRESS_MS) event.stopPropagation() }
  const holdOnce = (event: KeyboardEvent) => { if (event.repeat && event.key === 'Enter') event.preventDefault() }

  return (
    <div className={styles.bar}>
      <p id="start-hint" role="status" className={styles.hint}>
        {alone && copied === false ? <>Your browser blocked copying. Select this link instead: <span className={styles.link}>{inviteLink(state.code)}</span></> : words}
      </p>
      <div className={styles.buttons} onClickCapture={pressOnce} onKeyDownCapture={holdOnce}>
        {alone && <button type="button" className="button" onFocus={() => { onCopy.current = true }} onBlur={() => { onCopy.current = false }} onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy invite link'}</span></button>}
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
        {/* one button for both, so that the keyboard stays on it */}
        <Button
          ref={main}
          primary={may || alone}
          cue={alone ? 'ui-click' : 'ui-confirm'}
          className={styles.main}
          aria-disabled={!(may || alone) || undefined}
          aria-describedby="start-hint"
          onClick={() => {
            if (alone) {
              added.current = performance.now()
              addBot()
              return
            }
            sendHeldChoices()
            send({ type: 'start' })
          }}
        >
          {alone ? 'Add a bot' : 'Start the game'}
        </Button>
      </div>
    </div>
  )
}

function GuestBar({ state, me }: Props) {
  const send = useGame((game) => game.send)
  const ready = Boolean(me.ready)
  return (
    <div className={styles.bar}>
      <p role="status" className={styles.hint}>{!ready && <span className={styles.spare}>Choose a dream and a piece. </span>}{guestAdvice(state, me)}</p>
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
