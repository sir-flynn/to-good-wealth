import type { GameState, Hidden, Player } from '../../net/protocol'
import { money } from '../../net/money'
import type { Fact } from '../common/FactList'

/** How owning up today adds up. */
export const hiddenFacts = ({ tax, interest, penalty, total }: Hidden): Fact[] => [
  { label: 'Tax', value: money(tax) },
  ...(interest > 0 ? [{ label: 'Interest', value: money(interest) }] : []),
  { label: 'Penalty', value: money(penalty) },
  { label: 'To tell it today', value: money(total), strong: true },
]

/** What waiting risks. */
export const hiddenRisk = ({ later, asking, named }: Hidden): string =>
  `${asking ? 'It has asked, and at your next payday it will look.' : 'It may ask at any payday, and then this costs more.'} If it finds it for itself, that is ${money(later)}${named ? ', and your name in public' : ' and some of your name'}.`

/** Why a player cannot own up just now, or null while they can. */
export function tellShut(state: GameState, me: Player): string | null {
  if (state.turnId !== me.id) return 'You can tell it on your own turn.'
  return state.phase === 'choose' ? 'Choose a deal first. Then you can tell it.' : null
}
