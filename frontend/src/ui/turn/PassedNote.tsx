import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { passedNews } from '../logic/passed'

/** Why somebody's turn has just gone by without them. */
export const PassedNote = ({ state, myId }: { state: GameState; myId: string }) =>
  passedNews(state, myId).map((news) => <p key={news} className={text.note}>{news}</p>)
