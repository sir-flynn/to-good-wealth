import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { named, troubling } from '../logic/relying'

/** On the day somebody leaves The Grind: who has not forgotten them. */
export function ArrivalNote({ me }: { me: Player }) {
  const groups = troubling(me).filter(({ group }) => group !== 'town')
  if (groups.length === 0) return null
  return <p className={text.body}>These people are still counting on you, and may write: {groups.map(named).join('; ')}.</p>
}
