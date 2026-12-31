import type { Card, GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { isDeal } from '../logic/cardMoney'
import { capital } from '../logic/balanceSheet'
import { quarterAt, quarterCalled, quarterName, standsWords } from '../logic/quarters'

/** Which quarter a hotel is in before a stake is bought and, once something has been, where it stands and who runs that now. */
export function WhereItStands({ card, state, me, className = '' }: { card: Card; state: GameState; me: Player; className?: string }) {
  const hotel = card.kind === 'venture'
  if (me.ring !== 'outer' || !(hotel || isDeal(card)) || !state.quarters?.length) return null
  if (hotel && !card.taken && !card.ownerId) {
    const here = quarterAt(state, me.pos)
    return here ? <p className={`${text.quiet} ${className}`}>{capital(quarterName(state, here))}. {standsWords(state, me, here, card.cashflow ?? 0, state.race?.worth.quarter ?? 0)}</p> : null
  }
  if (!card.taken || (hotel && card.ownerId !== me.id)) return null
  const stands = quarterCalled(state, me.holdings.findLast(({ quarter, name }) => quarter && name === card.title)?.quarter)
  if (!stands) return null
  return <p className={`${text.quiet} ${className}`}>It stands in {quarterName(state, stands.id)}{stands.runnerId === me.id ? ', which you run' : ''}.</p>
}
