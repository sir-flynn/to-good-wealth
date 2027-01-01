import { money } from '../../net/money'
import type { CasinoCard } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import text from '../common/text.module.css'
import { bringsBack, spinNews, upOrDown } from '../logic/casino'

interface Props { casino: CasinoCard; /** What the casino has made tonight, from everybody together. */ house?: number; /** The player at the table, when it is not this one. */ watching?: string }

const oddsAt = ({ bets }: CasinoCard) => bets[0] && `The odds are true. There are 37 numbers, 0 to 36, but a win pays as if there were 36. So £100 brings back ${bringsBack(bets[0])} on average, whichever bet is made.`

/** How the evening is going, for the player and for the house. */
export function casinoFacts({ casino, house, watching }: Props): Fact[] {
  const { spins, table, net, last, lesson } = casino
  const left = lesson !== undefined
  const facts: Fact[] = [
    ...(left ? [] : [{ label: 'Spins left', value: `${spins}` }]),
    ...(!left && last ? [{ label: `${watching ?? 'You'} this evening`, value: upOrDown(net) }] : []),
    ...(!left && table > 0 ? [{ label: 'On the table', value: money(table), explain: 'What you have won and left there. It goes home with you when you walk away, unless you bet it first.' }] : []),
    ...(house === undefined ? [] : [{ label: 'The house tonight', value: upOrDown(house), explain: last && oddsAt(casino) }]),
  ]
  return watching ? facts.map(({ label, value }) => ({ label, value })) : facts // the explanations are for whoever bets
}

/** How the last spin went and, before the first, why it goes that way. */
export function CasinoNote({ casino, watching }: Props) {
  const { net, last, lesson } = casino
  const who = watching ?? 'You'
  const odds = oddsAt(casino)
  return (
    <>
      {last && <p>{spinNews(last, who)}</p>}
      {lesson !== undefined && <p className={text.note}>{who} went home {upOrDown(net)}.</p>}
      {lesson && <p>{lesson}</p>}
      {!last && lesson === undefined && odds && <p className={text.quiet}>{odds}</p>}
    </>
  )
}
