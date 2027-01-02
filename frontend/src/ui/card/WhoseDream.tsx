import type { Card, GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { whoseDream } from '../logic/whoseDream'

/** Under whatever card a landing on somebody else's dream has brought: which dream this is, and who wants it. */
export function WhoseDream({ card, state, me }: { card: Card; state: GameState; me: Player }) {
  const about = card.kind === 'dream' ? null : whoseDream(state, me.id)
  return about && <p className={text.quiet}>{about}</p>
}
