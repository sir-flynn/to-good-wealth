import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { closingNews, signed } from '../logic/fame'

/** At the start of a turn: what has reached the papers since the last one, and how long the game has to run. */
export function FameNews({ state, me }: { state: GameState; me: Player }) {
  const news = me.fame?.news
  return (
    <>
      {news && <p className={text.body}>{news.text} <strong>Reputation {signed(news.change)}.</strong></p>}
      {state.closing && <p className={text.quiet}>{closingNews(state)}</p>}
    </>
  )
}
