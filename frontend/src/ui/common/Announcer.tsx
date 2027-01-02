import type { GameState } from '../../net/protocol'
import { announcement } from '../logic/announcement'
import { LAST_SECONDS, useCountdown } from '../turn/useCountdown'
import text from './text.module.css'

const AGAIN = 10

interface Props { state: GameState; myId: string; moving: boolean }

/** Tells screen readers whose turn it is, what card came up, and twice that time is running out. */
export function Announcer({ state, myId, moving }: Props) {
  const { phase, waiting, turnId, deadline } = state
  const seconds = useCountdown(deadline)
  const mine = phase === 'card' ? waiting.includes(myId) : turnId === myId
  return (
    <>
      <p className={text.hidden} aria-live="polite">{!moving && announcement(state, myId)}</p>
      <p className={text.hidden} aria-live="polite">{mine && seconds !== null && `${seconds > AGAIN ? LAST_SECONDS : AGAIN} seconds left.`}</p>
    </>
  )
}
