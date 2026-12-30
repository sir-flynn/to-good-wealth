import { hasDream } from '../../net/hasDream'
import type { Card, GameState, Player } from '../../net/protocol'
import { ReserveNote } from '../affairs/ReserveNote'
import text from '../common/text.module.css'
import { onOwnDream } from '../logic/cardMoves'
import { dreamGap, dreamOf } from '../logic/progress'
import { plural } from '../logic/words'
import { dreamCheaper } from '../logic/world'

/** Whose dream this is not, or the stamps it still needs. The cash is told beside its price. */
export function DreamNote({ card, state, me }: { card: Card; state: GameState; me: Player }) {
  const dream = dreamOf(state, me)
  if (!dream || hasDream(me)) return null
  if (!onOwnDream(state, me)) return <p className={text.quiet}>Your dream is {dream.name}.</p>
  const { stamps } = dreamGap(me, dream)
  const cheaper = dreamCheaper(dream)
  return (
    <>
      {dream.brings && <p className={text.quiet}>What it brings: {dream.brings}</p>}
      {stamps > 0 && <p className={text.note}>You still need {plural(stamps, 'more stamp')}.</p>}
      <ReserveNote reserve={card.reserve} me={me} />
      {cheaper && <p className={text.quiet}>{cheaper}</p>}
    </>
  )
}
