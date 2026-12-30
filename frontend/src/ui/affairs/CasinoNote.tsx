import { money } from '../../net/money'
import type { CasinoCard } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { bringsBack, spinNews, upOrDown } from '../logic/casino'

interface Props { casino: CasinoCard; /** What the casino has made tonight, from everybody together. */ house?: number; /** The player at the table, when it is not this one. */ watching?: string }

/** How the evening is going, for the player and for the house, and why it goes that way. */
export function CasinoNote({ casino: { bets, spins, table, net, last, lesson }, house, watching }: Props) {
  const who = watching ?? 'You'
  const left = lesson !== undefined
  const odds = bets[0] && `The odds are true. There are 37 numbers, 0 to 36, but a win pays as if there were 36. So £100 brings back ${bringsBack(bets[0])} on average, whichever bet is made.`
  return (
    <>
      {last && <p className={text.body}>{spinNews(last, who)}</p>}
      {left && <p className={text.note}>{who} went home {upOrDown(net)}.</p>}
      {lesson && <p className={text.body}>{lesson}</p>}
      <FactList facts={[
        ...(left ? [] : [{ label: 'Spins left', value: `${spins}` }]),
        ...(!left && last ? [{ label: `${who} this evening`, value: upOrDown(net) }] : []),
        ...(!left && table > 0 ? [{ label: 'On the table', value: money(table), explain: 'What you have won and left there. It goes home with you when you walk away, unless you bet it first.' }] : []),
        ...(house === undefined ? [] : [{ label: 'The house tonight', value: upOrDown(house), explain: last && odds }]),
      ]} />
      {!last && !left && odds && <p className={text.quiet}>{odds}</p>}
    </>
  )
}
