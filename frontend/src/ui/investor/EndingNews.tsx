import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { endingNews } from '../logic/investing'

/** A company this player held shares in has gone, with what that brought or cost them. */
export const EndingNews = ({ state, me }: { state: GameState; me: Player }) =>
  endingNews(state, me).map((news) => <p key={news} className={text.note}>{news}</p>)
