import type { GameState } from '../../net/protocol'
import { announcement } from '../logic/announcement'
import text from './text.module.css'

/** Tells screen readers whose turn it is and what card came up. */
export function Announcer({ state, myId, moving }: { state: GameState; myId: string; moving: boolean }) {
  return <p className={text.hidden} aria-live="polite">{!moving && announcement(state, myId)}</p>
}
