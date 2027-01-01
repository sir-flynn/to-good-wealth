import type { GameState, Player } from '../../net/protocol'
import { DreamEmblem } from '../card/DreamEmblem'
import { useDreamInView } from '../card/useDreamInView'
import { Whose } from '../card/Whose'
import { FromNowOn } from '../dream/FromNowOn'
import { forTheBuyer, forTheRest } from '../logic/dreamNews'
import { dreamOf } from '../logic/progress'
import { Emblem } from '../table/emblems/Emblem'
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
  const dream = dreamOf(state, buyer)
  return (
    <TableNews
      picture title={mine ? 'You won your dream' : `${buyer.name} won their dream`}
      whose={!mine && dream && <Whose colour={buyer.colour}>{dream.name}</Whose>}
      emblem={dream ? <DreamEmblem dreamId={dream.id} won /> : <Emblem name="picture" />}
      subtitle={mine && dream && `${dream.name} is yours.`} goal={goalAfter(state, mine)} about={mine && <FromNowOn state={state} me={me} />}
      facts={mine ? forTheBuyer(state, me) : forTheRest(state, me, buyer)} busy={busy} onCarryOn={onCarryOn}
    />
  )
}
