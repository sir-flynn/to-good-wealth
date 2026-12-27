import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'
import { onOwnDream } from '../logic/cardMoves'
import { dreamGap, dreamOf } from '../logic/progress'
import { listOf, plural } from '../logic/words'

/** Why the dream on this space cannot be bought yet. */
export function DreamNote({ state, me }: { state: GameState; me: Player }) {
  const dream = dreamOf(state, me)
  if (!dream || me.fame) return null
  if (!onOwnDream(state, me)) return <p className={text.quiet}>Your dream is {dream.name}.</p>
  const gap = dreamGap(me, dream)
  const needs = [gap.cash > 0 ? `${money(gap.cash)} more` : '', gap.stamps > 0 ? plural(gap.stamps, 'more stamp') : '']
  return <p className={text.note}>You still need {listOf(needs.filter(Boolean))}.</p>
}
