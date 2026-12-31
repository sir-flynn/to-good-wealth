import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { lastBuys } from '../logic/lastBuys'
import { listOf, plural } from '../logic/words'
import { useOpenPanel } from '../panels'
import styles from './LastBuys.module.css'

const LISTED = 4

/** On a last turn, what this player's cash can still do for their points. It is worth nothing in itself. */
export function LastBuys({ state, me }: { state: GameState; me: Player }) {
  const open = useOpenPanel()
  const found = lastBuys(state, me)
  if (!found) return null
  const { buys, best } = found
  const inside = me.ring === 'inner'
  if (buys.length === 0) return <p className={text.quiet}>{inside ? 'Cash brings no points, and paying off as much as you can would not get you out of The Grind.' : me.holdings.some(({ ways = [] }) => ways.length > 0) ? 'Cash brings no points, and nothing you own can be made bigger with as much as you have.' : 'Cash brings no points, and there is nothing left to do to what you own.'} What you land on may still bring some.</p>
  const more = buys.length - LISTED
  return (
    <section className={styles.buys} aria-label="What your cash can still do">
      <p><strong>{best ? `${shortMoney(best.cost)} can still bring you ${plural(best.points, 'point')}.` : 'Nothing your cash can do brings another point.'}</strong></p>
      <ul className={styles.list}>
        {buys.slice(0, LISTED).map(({ id, name, how, cost, points }) => (
          <li key={id}><span>{name}. {how} for {shortMoney(cost)}.</span><span className={styles.points}>{points > 0 ? `+${points}` : best?.names.includes(name) ? '0 alone' : '0'}</span></li>
        ))}
      </ul>
      {best && best.names.length > 1 && <p className={text.quiet}>For the {best.points}, {inside ? 'pay off' : 'do'} {listOf(best.names)} together.</p>}
      {more > 0 && <p className={text.quiet}>And {plural(more, 'more thing')} you could do.</p>}
      {best && <Button onClick={() => open('statement')}>{inside ? 'Go to what you owe' : 'Go to what you own'}</Button>}
    </section>
  )
}
