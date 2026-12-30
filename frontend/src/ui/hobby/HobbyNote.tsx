import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { hobbyLine } from '../logic/hobby'

/** Beside a player's money, what their hobby costs and how far they have got. */
export function HobbyNote({ me }: { me: Player }) {
  const line = hobbyLine(me)
  return line && <p className={text.quiet}>{line}</p>
}
