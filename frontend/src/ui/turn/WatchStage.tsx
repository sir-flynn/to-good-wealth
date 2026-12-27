import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { lastTurn } from '../logic/closing'
import { plural } from '../logic/words'
import { Stage } from './Stage'

interface Props { state: GameState; me: Player }

export function WatchStage({ state, me }: Props) {
  const player = state.players.find((p) => p.id === state.turnId)
  const doing = state.phase === 'choose' ? 'choosing between a small and a big deal' : 'about to roll'
  const last = lastTurn(state, me)
  return (
    <Stage title={`${player?.name}'s turn`}>
      {player?.escapedTurn === state.turnNo && <p className={text.note}>{player.name} has escaped The Grind.</p>}
      <p className={text.body}>{player?.name} is {doing}.</p>
      {last && <p className={text.note}>{last}</p>}
      {!last && me.skipTurns > 0 && <p className={text.note}>You miss your next {me.skipTurns === 1 ? 'turn' : plural(me.skipTurns, 'turn')}.</p>}
    </Stage>
  )
}
