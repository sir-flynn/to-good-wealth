import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { signed } from '../logic/fame'

/** What somebody had kept back, which came out as the game ended and moved their points. It is kept with the result, since life may go on. */
export const LastDayNews = ({ state, myId }: { state: GameState; myId: string }) => (
  state.result?.loose.map((end) => {
    const name = state.players.find(({ id }) => id === end.playerId)?.name
    if (end.kind !== 'news' || !name) return null
    const mine = end.playerId === myId
    return <p key={end.playerId} className={text.note}>On the last day, “{end.about}” came back for {mine ? 'you' : name}. {mine ? end.text : `${name} was told: “${end.text}”`} Reputation {signed(end.change ?? 0)}.</p>
  })
)
