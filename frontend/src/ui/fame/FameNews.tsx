import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { lastTurn } from '../logic/closing'
import { signed } from '../logic/fame'

/** At the start of a turn: whether it is the last, what people make of a player who has just become known, and what has reached the papers. */
export function FameNews({ state, me }: { state: GameState; me: Player }) {
  const { fame } = me
  const last = lastTurn(state, me)
  const newlyKnown = fame && fame.past.length === 0
  return (
    <>
      {last && <p className={text.note}>{last}</p>}
      {newlyKnown && <p className={text.quiet}>People know who you are now. {fame.name}: {fame.why.charAt(0).toLowerCase() + fame.why.slice(1)}</p>}
      {fame?.news && <p className={text.body}>{fame.news.about && <strong className={text.note}>“{fame.news.about}” has come back. </strong>}{fame.news.text} <strong>Reputation {signed(fame.news.change)}.</strong>{!fame.news.about && " That was your family's doing, not yours."}</p>}
    </>
  )
}
