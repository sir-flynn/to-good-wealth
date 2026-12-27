import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { onOwnDream } from '../logic/cardMoves'
import { dreamGap, dreamOf } from '../logic/progress'
import { plural } from '../logic/words'

/** Whose dream this is not, or the stamps it still needs. The cash is told beside its price. */
export function DreamNote({ state, me }: { state: GameState; me: Player }) {
  const dream = dreamOf(state, me)
  if (!dream || me.fame) return null
  if (!onOwnDream(state, me)) return <p className={text.quiet}>Your dream is {dream.name}.</p>
  const { stamps } = dreamGap(me, dream)
  return stamps > 0 && <p className={text.note}>You still need {plural(stamps, 'more stamp')}.</p>
}
