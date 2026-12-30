import type { GameState, Player } from '../../net/protocol'
import { useDreamInView } from '../card/useDreamInView'
import { forTheBuyer, forTheRest } from '../logic/dreamNews'
import { dreamOf } from '../logic/progress'
import { TableNews } from './TableNews'

interface Props { state: GameState; me: Player; buyer: Player; busy: boolean; onCarryOn: () => void }

/** Once the table is playing on after the end, a dream is only a dream. */
function goalAfter({ encore }: GameState, mine: boolean): string {
  if (encore) return mine ? 'It took a little longer, and it is every bit as good.' : 'Nothing is counted now, so be glad for them.'
  return mine ? 'Now finish with the most points.' : 'The game goes on. Most points wins.'
}

/** A dream has been won, and the goal changes for everybody. */
export function DreamNews({ state, me, buyer, busy, onCarryOn }: Props) {
  useDreamInView(state.card, state)
  const mine = buyer.id === me.id
  const dream = dreamOf(state, buyer)?.name
  return (
    <TableNews
      title={mine ? 'You won your dream' : `${buyer.name} won their dream`} subtitle={mine ? `${dream} is yours.` : dream} icon="kind:dream"
      goal={goalAfter(state, mine)}
      facts={mine ? forTheBuyer(state, me) : forTheRest(state, me, buyer)} busy={busy} onCarryOn={onCarryOn}
    />
  )
}
