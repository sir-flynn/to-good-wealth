import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { stageNews } from '../logic/closing'
import { justKnown, signed } from '../logic/fame'

/** At the start of a turn: what is different about this round of the countdown, what people make of a player who has just become known, and what has reached the papers. */
export function FameNews({ state, me }: { state: GameState; me: Player }) {
  const { fame } = me
  const stage = stageNews(state, me)
  return (
    <>
      {stage && <p className={text.note}>{stage}</p>}
      {fame && justKnown(state, me) && <p className={text.quiet}>{hasDream(me) ? 'The papers know who you are now.' : `People out here have heard of you. Your reputation starts at ${fame.reputation}.${me.craze?.mark ? ` Saying nothing about that bad offer cost you ${me.craze.mark}.` : ''}`} {fame.name}: {fame.why.charAt(0).toLowerCase() + fame.why.slice(1)}</p>}
      {fame?.news && <p className={text.body}>{fame.news.about && <strong className={text.note}>“{fame.news.about}” has come back. </strong>}{fame.news.text} <strong>Reputation {signed(fame.news.change)}.</strong>{!fame.news.about && " That was your family's doing, not yours."}</p>}
    </>
  )
}
