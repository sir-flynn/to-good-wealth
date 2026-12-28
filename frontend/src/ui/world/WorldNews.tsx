import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { dreamOf } from '../logic/progress'
import { dreamCheaper, worldCost, worldEffect } from '../logic/world'
import { useOncePerGame } from '../turn/useOncePerGame'

/** At the start of a turn, the first after each step: what has reached the news, and what it means for this player. */
export function WorldNews({ state, me }: { state: GameState; me: Player }) {
  const { world } = state
  const show = useOncePerGame(`tgw-world-${world?.phase}`, Boolean(world), state)
  if (!world || !show) return null
  const dream = !me.fame && me.ring === 'outer' ? dreamOf(state, me) : undefined
  const meaning = [worldEffect(world, me), worldCost(world, me.id), world.phase === 'on' && dream ? dreamCheaper(dream) : null].filter(Boolean)
  return (
    <>
      <p className={text.note}>{world.body}</p>
      {meaning.length > 0 && <p className={text.quiet}>{meaning.join(' ')}</p>}
    </>
  )
}
