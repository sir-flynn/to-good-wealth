import type { Card, GameState, Player } from '../../net/protocol'
import { HardshipNote } from '../card/HardshipNote'
import { MonthlyLine } from '../card/MonthlyLine'
import { WhoseDream } from '../card/WhoseDream'
import text from '../common/text.module.css'
import { SavedNote } from '../craze/SavedNote'
import { CoverNote } from '../insurance/CoverNote'
import { Thanks } from '../landmarks/Thanks'

interface Props { card: Card; state: GameState; me: Player; watching?: string }

/** Whoever's money has just run out hears that first, and then what the card is about. */
export const isSunk = ({ lastRoll, turnId }: GameState) => Boolean(lastRoll?.freshStart) && lastRoll?.playerId === turnId

/** What may go with any card about people, and has nothing to do with what it asks: what somebody's gift or cover took off it, what the landing itself brought, and whose dream they stand before. */
export function Besides({ card, state, me, watching }: Props) {
  return (
    <>
      {!watching && <Thanks card={card} state={state} />}
      <SavedNote card={card} legacy={state.legacy} watching={watching} />
      {card.help && <p className={watching ? text.quiet : text.note}>{watching ? `${watching} was told: “${card.help}”` : card.help}</p>}
      <CoverNote card={card} mine={!watching} />
      <MonthlyLine card={card} watching={watching} />
      {!isSunk(state) && <HardshipNote state={state} myId={me.id} />}
      {!card.row && card.kind !== 'caller' && <WhoseDream card={card} state={state} me={me} />} {/* a contract comes before the landing, which will say, and a caller after it */}
    </>
  )
}
