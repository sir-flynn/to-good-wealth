import type { GameState, Player } from '../../net/protocol'
import { forTheTable } from '../logic/dreamNews'
import { TableNews } from './TableNews'

/** The last lap has been called, and what counts at the end is news to everybody. */
export function ClockNews({ state, me, onCarryOn }: { state: GameState; me: Player; onCarryOn: () => void }) {
  const { why, firstId } = state.closing ?? {}
  const called = why === 'called'
  const first = firstId === me.id ? 'You' : state.scores?.find(({ playerId }) => playerId === firstId)?.name
  const reached = why === 'flag' ? `${first ?? 'Somebody'} reached the flag.` : 'It has been a long evening.'
  return (
    <TableNews
      title={called ? 'Time has been called' : 'The last lap'} subtitle={called ? 'Everybody agreed.' : reached} icon="kind:craze"
      goal="Finish this round, then everybody has one more turn. Most points wins." facts={forTheTable(state, me)} onCarryOn={onCarryOn}
    />
  )
}
