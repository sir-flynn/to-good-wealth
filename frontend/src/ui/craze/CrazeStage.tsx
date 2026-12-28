import type { Card, GameState } from '../../net/protocol'
import { CrazeFacts } from './CrazeFacts'
import { CrazeOutcome } from './CrazeOutcome'

interface Props { card: Card; state: GameState; mine: boolean }

/** What goes with the story of a turn of fame: where things stand, then what came of it. */
export function CrazeStage({ card: { craze }, state, mine }: Props) {
  const player = state.players.find(({ id }) => id === state.turnId)
  if (!craze || !player) return null
  return craze.outcome ? <CrazeOutcome face={craze} player={player} mine={mine} /> : <CrazeFacts face={craze} player={player} mine={mine} />
}
