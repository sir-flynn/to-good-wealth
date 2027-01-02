import type { Card, GameState, Player } from '../../../net/protocol'
import type { ActionSender } from '../../turn/useAction'
import { Cards } from './cards'

/** For tests: a card just as the game deals it, for whoever's it is and whoever looks on, with nothing left to fetch. */
export const OnTable = ({ card, state, me, act, busy }: ActionSender & { card: Card; state: GameState; me: Player }) => (
  <Cards dealt={card.from ? 'letter' : 'card'} state={{ ...state, card }} me={me} act={act} busy={busy} waiting={state.waiting.includes(me.id)} moment="a" onCarryOn={() => {}} buyer={null} legacy={null} question={undefined} />
)
