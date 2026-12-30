import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { named, nextInLine, troubling } from '../logic/relying'

/** The same list for everybody else at the table, in a line or two. */
export function WhoCounts({ state, player }: { state: GameState; player: Player }) {
  const groups = troubling(player).filter(({ group }) => hasDream(player) || group !== 'town')
  if (groups.length === 0) return null
  const next = hasDream(player) && nextInLine(state, player)
  return (
    <p className={text.quiet}>
      Counted on by: {groups.map(named).join('; ')}.{next && ` ${next.when}: ${next.who}.`}
    </p>
  )
}
