import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { EndingNews } from '../investor/EndingNews'
import { isAway } from '../logic/away'
import { stageNews } from '../logic/closing'
import { timeInHand } from '../logic/craze'
import { EXTRA_DICE } from '../logic/dice'
import { plural } from '../logic/words'
import { SecondTurn } from '../race/SecondTurn'
import { Stage } from './Stage'

interface Props { state: GameState; me: Player }

export function WatchStage({ state, me }: Props) {
  const player = state.players.find((p) => p.id === state.turnId)
  const doing = state.phase === 'choose' ? 'choosing between a small and a big deal' : 'about to roll'
  const stage = stageNews(state, me)
  const famous = player && timeInHand(player, false)
  return (
    <Stage title={`${player?.name}'s turn`}>
      {player?.escapedTurn === state.turnNo && <p className={text.note}>{player.name} has escaped The Grind.</p>}
      {player && !isAway(player) && !player.still && <p className={text.body}>{player.name} is {doing}.</p>}
      <SecondTurn state={state} myId={me.id} />
      <EndingNews state={state} me={me} />
      {famous && <p className={text.quiet}>{famous}</p>}
      {player && player.boostTurns > 0 && state.phase === 'roll' && <p className={text.quiet}>{EXTRA_DICE}</p>}
      {stage && <p className={text.note}>{stage}</p>}
      {!stage && me.skipTurns > 0 && !state.passed?.some(({ playerId }) => playerId === me.id) && <p className={text.note}>You miss your next {me.skipTurns === 1 ? 'turn' : plural(me.skipTurns, 'turn')}.</p>}
    </Stage>
  )
}
