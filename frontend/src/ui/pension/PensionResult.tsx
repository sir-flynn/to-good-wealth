import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { pensionHindsight } from '../logic/pension'

/** What the pension came to in the end, and what a different start would have made of it. */
export function PensionResult({ me }: { me: Player }) {
  if (!me.pension) return null
  return pensionHindsight(me.pension).map((line) => <p key={line} className={text.quiet}>{line}</p>)
}
