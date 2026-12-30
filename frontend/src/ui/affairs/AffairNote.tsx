import type { Card, GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { isDeal } from '../logic/cardMoney'
import { mendingOf } from '../logic/mending'
import { CasinoNote } from './CasinoNote'
import { DaysNote } from '../tax/DaysNote'
import { ReturnFacts } from '../tax/ReturnFacts'
import { MendingNote } from './MendingNote'
import { SellerSays } from './SellerSays'

interface Props { card: Card; state: GameState; me: Player; /** The player whose card it is, when it is not this one. */ watching?: string }

/** What a card says besides its story: the seller's word, a snag, something to mend, what a tax return comes to, the casino's table, and what the car has taught. */
export function AffairNote({ card, state, me, watching }: Props) {
  const mending = mendingOf(card)
  const owner = state.players.find(({ id }) => id === state.turnId)
  const lesson = card.kind === 'car' && (!mending || mending.outcome) && owner?.car?.lesson // once its story is over
  return (
    <>
      {isDeal(card) && <SellerSays card={card} me={me} mine={!watching} />}
      {card.return && !card.tax?.outcome && <ReturnFacts figures={card.return} />}
      {!watching && <DaysNote card={card} abroad={me.taxes?.abroad} />}
      {mending && <MendingNote card={card} mending={mending} owner={owner} watching={watching} />}
      {card.casino && <CasinoNote casino={card.casino} house={state.house} watching={watching} />}
      {lesson && <p className={text.quiet}>{lesson}</p>}
    </>
  )
}
