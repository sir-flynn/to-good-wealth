import { hasDream } from '../../net/hasDream'
import type { Fame, GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { justKnown, signed } from '../logic/fame'

/** At the start of a turn: what people make of a player who has just become known. */
export function FameNews({ state, me }: { state: GameState; me: Player }) {
  const { fame } = me
  if (!fame || !justKnown(state, me)) return null
  return <p className={text.quiet}>{hasDream(me) ? 'The papers know who you are now.' : `People out here have heard of you. Your reputation starts at ${fame.reputation}.${me.craze?.mark ? ` Saying nothing about that bad offer cost you ${me.craze.mark}.` : ''}`} {fame.name}: {fame.why.charAt(0).toLowerCase() + fame.why.slice(1)}</p>
}

/** What has reached the papers since this player's last turn. */
export const PaperNews = ({ news }: { news: NonNullable<Fame['news']> }) => (
  <p className={text.body}>{news.about && <strong className={text.note}>“{news.about}” has come back. </strong>}{news.text} <strong>Reputation {signed(news.change)}.</strong>{!news.about && " That was your family's doing, not yours."}</p>
)
