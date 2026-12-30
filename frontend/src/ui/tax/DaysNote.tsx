import type { Abroad, Card } from '../../net/protocol'
import text from '../common/text.module.css'
import { daysLine } from '../logic/abroad'

/** What going somewhere in Britain does to the days of somebody who lives abroad. */
export function DaysNote({ card, abroad }: { card: Card; abroad?: Abroad }) {
  if (!abroad || !card.days || card.taken) return null
  return <p className={text.note}>{daysLine(abroad, card.days, card.kind === 'residency')}</p>
}
