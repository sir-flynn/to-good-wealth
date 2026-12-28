import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { signed } from '../logic/fame'

/** What somebody had kept back, which came out as the game ended and moved their points. */
export const LastDayNews = ({ state, myId }: { state: GameState; myId: string }) => (
  state.players.map(({ id, name, fame }) => fame?.news?.last && (
    <p key={id} className={text.note}>{id === myId ? 'You' : name}, on {fame.news.about}. {fame.news.text} Reputation {signed(fame.news.change)}.</p>
  ))
)
