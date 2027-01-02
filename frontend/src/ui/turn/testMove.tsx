import type { GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { slipsFor } from '../logic/slips'
import { thingsOf } from '../logic/things'
import { Throw } from '../table/Throw'
import { FlyButton } from '../hobby/FlyButton'
import { MoveParts } from './MoveParts'
import { useMove } from './useMove'

/** For tests: all that a player is told of a move, which is the move itself, the dice where it is time for them, and then the whole words of every slip on their things. */
export function TheMove({ state, me, moving = false }: { state: GameState; me: Player; moving?: boolean }) {
  const move = useMove(state, me, moving)
  const slips = slipsFor(state, me, useGame(({ mine }) => mine))
  return (
    <section aria-label={move.needed ? 'Your move' : 'Current move'}>
      <MoveParts move={move} />
      {move.moment === 'roll' && <><FlyButton {...move.props} closed={false} /><Throw {...move.props} /></>}
      {thingsOf(me).flatMap((thing) => slips[thing]).map(({ key, words }) => <p key={key}>{words}</p>)}
    </section>
  )
}
