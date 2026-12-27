import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { closingNews } from '../logic/fame'
import { plural } from '../logic/words'
import { Stage } from './Stage'

interface Props { state: GameState; me: Player }

export function WatchStage({ state, me }: Props) {
  const player = state.players.find((p) => p.id === state.turnId)
  const choosing = state.phase === 'choose'
  return (
    <Stage title={choosing ? 'Small or big deal' : 'About to roll'}>
      {player?.escapedTurn === state.turnNo && <p className={text.note}>{player.name} has escaped The Grind.</p>}
      <p className={text.body}>{choosing && `${player?.name} is choosing. `}There is nothing you need to do.</p>
      {state.closing && <p className={text.quiet}>{closingNews(state)}</p>}
      {me.skipTurns > 0 && <p className={text.note}>You miss your next {me.skipTurns === 1 ? 'turn' : plural(me.skipTurns, 'turn')}.</p>}
    </Stage>
  )
}
