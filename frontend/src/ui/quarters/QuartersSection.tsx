import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { Part } from '../players/Sheet'
import { QuarterList } from './QuarterList'

/** Who runs which quarter today, and that it counts for nothing until the end. */
export function QuartersSection({ state, me }: { state: GameState; me: Player }) {
  if (!state.quarters?.length) return null
  return (
    <Part title="The four quarters">
      <QuarterList state={state} me={me} />
      <p className={text.quiet}>Whoever's things in a quarter pay the most runs it. Each is worth {state.race?.worth.quarter} points at the end, and nothing before that. What something already paid in The Grind does not count here, only what you have added to it since.</p>
    </Part>
  )
}
