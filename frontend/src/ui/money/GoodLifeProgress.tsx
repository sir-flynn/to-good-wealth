import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { dreamReady, stampWords } from '../logic/dreamRoute'
import { cashProgress, dreamOf, stampProgress, towardsDream } from '../logic/progress'
import { NextInLine } from '../relying/NextInLine'
import { DreamButton } from './DreamButton'
import { DreamWay } from './DreamWay'
import styles from './Progress.module.css'

/** What the dream still needs, until there is nothing more to say than how far it is, and what each payday brings. */
export function GoodLifeProgress({ state, me }: { state: GameState; me: Player }) {
  const dream = dreamOf(state, me)
  return (
    <div className={styles.progress}>
      {dream && !dreamReady(state, me) && (
        <>
          <DreamButton dream={dream} />
          <DreamWay state={state} me={me} />
          <p className={text.quiet}>{shortMoney(towardsDream(me))} of {shortMoney(priceNow(dream))}{me.reserved ? `, with ${shortMoney(me.reserved)} put down` : ''}</p>
          <ProgressBar value={cashProgress(me, dream)} label="Dream price in cash" />
          <p className={text.quiet}>{stampWords(state, me)}</p>
          <ProgressBar value={stampProgress(me, dream)} label="Passport stamps needed" />
        </>
      )}
      <p className={styles.month}>
        <span>Each payday</span>
        <span>+{money(me.outerIncome)}</span>
      </p>
      {me.residency && me.residency.months.length > 0 && (
        <p className={styles.month}>
          <span>{me.residency.place.name}</span>
          <span>-{money(me.residency.cost)}</span>
        </p>
      )}
      <div className={styles.extra}><NextInLine state={state} me={me} /></div>
    </div>
  )
}
