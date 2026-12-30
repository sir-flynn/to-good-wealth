import type { GameState, Player } from '../../net/protocol'
import { forTheTable } from '../logic/dreamNews'
import { TableNews } from './TableNews'

/** The countdown has begun without a dream, and what counts at the end is news to everybody. */
export function ClockNews({ state, me, onCarryOn }: { state: GameState; me: Player; onCarryOn: () => void }) {
  const called = state.closing?.why === 'called'
  return (
    <TableNews
      title={called ? 'Time has been called' : 'The end is in sight'} subtitle={called ? 'Everybody agreed.' : 'It has been a long evening.'} icon="kind:craze"
      goal="Most points wins when the rounds run out." facts={forTheTable(state, me)} onCarryOn={onCarryOn}
    />
  )
}
