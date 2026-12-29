import { hasDream } from '../../net/hasDream'
import type { GameState, Player, World } from '../../net/protocol'
import text from '../common/text.module.css'
import { dreamOf } from '../logic/progress'
import { dreamCheaper, headlineOf, worldCost, worldEffect } from '../logic/world'

/** What has reached the news, and what it means for this player. */
export function WorldNews({ state, me, world }: { state: GameState; me: Player; world: World }) {
  const dream = !hasDream(me) && me.ring === 'outer' ? dreamOf(state, me) : undefined
  const meaning = [worldEffect(world, state, me), worldCost(world, me.id), world.phase === 'on' && dream ? dreamCheaper(dream) : null].filter(Boolean)
  const [headline, rest] = headlineOf(world)
  return (
    <>
      <p className={text.body}><strong className={text.note}>{headline}</strong>{rest}</p>
      {meaning.length > 0 && <p className={text.body}>{meaning.join(' ')}</p>}
    </>
  )
}
