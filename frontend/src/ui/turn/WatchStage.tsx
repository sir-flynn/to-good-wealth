import type { GameState, Player } from '../../net/protocol'
import { EndingNews } from '../investor/EndingNews'
import { isAway } from '../logic/away'
import { stageNews } from '../logic/closing'
import { timeInHand } from '../logic/craze'
import { EXTRA_DICE } from '../logic/dice'
import { plural } from '../logic/words'
import { SecondTurn } from '../race/SecondTurn'
import { SmallCard } from './SmallCard'

interface Props { state: GameState; me: Player }

/** Somebody else is about to roll, or to choose between two cards. */
export function WatchStage({ state, me }: Props) {
  const player = state.players.find((p) => p.id === state.turnId)
  const doing = state.phase === 'choose' ? 'choosing between a small and a big deal' : 'about to roll'
  const stage = stageNews(state, me)
  const famous = player && timeInHand(player, false)
  return (
    <SmallCard title={player ? `${player.name}'s turn` : 'The next turn'} colour={player?.colour}>
      {player?.escapedTurn === state.turnNo && <p><bdi>{player.name}</bdi> has escaped The Grind.</p>}
      {player && !isAway(player) && !player.still && <p><bdi>{player.name}</bdi> is {doing}.</p>}
      <SecondTurn state={state} myId={me.id} />
      <EndingNews state={state} me={me} />
      {famous && <p>{famous}</p>}
      {player && player.boostTurns > 0 && state.phase === 'roll' && <p>{EXTRA_DICE}</p>}
      {stage && <p>{stage}</p>}
      {!stage && me.skipTurns > 0 && !state.passed?.some(({ playerId }) => playerId === me.id) && <p>You miss your next {me.skipTurns === 1 ? 'turn' : plural(me.skipTurns, 'turn')}.</p>}
    </SmallCard>
  )
}
