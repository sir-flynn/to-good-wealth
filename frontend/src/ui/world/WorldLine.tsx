import type { GameState } from '../../net/protocol'
import { worldClock } from '../logic/world'
import type { OpenPanel } from '../panels'
import { Headline } from './Headline'

/** From its headline until it ends, always in view: what is happening to everybody, and for how long. Pressing it says what it does. */
export function WorldLine({ state, open }: { state: GameState; open?: OpenPanel }) {
  const { world } = state
  const clock = world && worldClock(world, state)
  if (!clock) return null
  return <Headline title={world.title} clock={clock} on={world.phase === 'on'} paper="world" news={`${state.code} ${world.id} ${world.phase}`} onOpen={open && (() => open('world'))} />
}
