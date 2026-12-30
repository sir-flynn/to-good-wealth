import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import type { OpenPanel } from '../panels'

interface Props { state: GameState; me: Player; open: OpenPanel }

/** Something to do while the others play: the reports can be read at any time, though not traded on. */
export function ReadReports({ state, me, open }: Props) {
  const needed = state.phase === 'card' ? state.waiting.includes(me.id) : state.turnId === me.id
  if (needed || me.ring !== 'inner' || !state.companies?.length) return null
  return <Button aria-haspopup="dialog" onClick={() => open('investor')}>Read the stock market</Button>
}
