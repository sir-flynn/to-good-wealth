import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { useGame } from '../../net/store'
import { Explain } from '../common/Explain'
import { arrivalLines } from '../logic/arrival'
import { incomeLines } from '../logic/balanceSheet'
import { creditWorth } from '../logic/credit'
import { STOPS_AT_DREAM } from '../logic/progress'
import { PensionResult } from '../pension/PensionResult'
import { ArrivalNote } from '../relying/ArrivalNote'
import styles from './Welcome.module.css'

export const arrivedKey = ({ code, turnNo }: Pick<GameState, 'code' | 'turnNo'>) => `${code}-${turnNo}`

/** On the turn a player leaves The Grind: what came with them and what else has changed. */
export function WelcomeWords({ me }: { me: Player }) {
  const secret = useGame((game) => game.mine?.arrival)
  const worth = creditWorth(me)
  const { carried } = me
  return (
    <>
      <p>You are out of The Grind{carried ? ', and what you built came with you' : ''}.</p>
      {carried ? arrivalLines(me, carried).map((line) => <p key={line}>{line}</p>) : <p>The first payday is already in your cash. Your old loans and monthly expenses are gone.</p>}
      {secret && <p>{secret}</p>}
      <p>{STOPS_AT_DREAM}</p>
      {worth && <p>{worth} There are no loans out here, so you can stop thinking about it.</p>}
      <ArrivalNote me={me} />
      <PensionResult me={me} />
    </>
  )
}

/** What each payday brings out here, and from what. */
export function EachPayday({ me }: { me: Player }) {
  const lines = me.carried ? incomeLines(me) : []
  return (
    <section aria-label="What came with you">
      {lines.length > 0 && <div className={styles.bar} aria-hidden="true">{lines.map(({ id, value }) => <i key={id} style={{ flexGrow: Math.max(0, value) }} />)}</div>}
      <dl className={styles.lines}>
        {lines.map(({ id, label, value }) => <div key={id}><dt><i aria-hidden="true" />{label}</dt><dd>{money(value)}</dd></div>)}
        <div className={styles.total}><dt>Each payday<Explain about="a payday out here">A payday out here is worth a hundred of the old ones.</Explain></dt><dd>{money(me.outerIncome)}</dd></div>
      </dl>
    </section>
  )
}
