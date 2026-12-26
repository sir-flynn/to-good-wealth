import type { Card } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'

/** Under a compulsory cost, how much of it insurance paid. */
export function CoverNote({ card: { cost = 0, covered = 0 }, mine }: { card: Card; mine: boolean }) {
  if (covered <= 0) return null
  return <p className={text.note}>{mine ? 'Your' : 'Their'} insurance paid {money(covered)} of it, leaving {money(cost - covered)}.</p>
}
