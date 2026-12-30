import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { dreamOf, grindProgress, hasEscaped } from '../logic/progress'
import { DreamButton } from './DreamButton'
import styles from './Progress.module.css'

export function GrindProgress({ state, me }: { state: GameState; me: Player }) {
  const dream = dreamOf(state, me)
  const { passive, expenses, cashflow } = me.finances
  return (
    <div className={styles.progress}>
      <p className={`${text.quiet} ${styles.extra}`}>{me.profession}, paid {money(me.salary)} a month</p>
      {dream && <div className={styles.dream}><DreamButton dream={dream} /></div>}
      <p>Passive income</p>
      <p className={styles.sum}>
        <span className={text.figure}>{money(passive)}</span>
        <span className={text.quiet}>of {money(expenses)} expenses</span>
      </p>
      <ProgressBar value={grindProgress(me)} label="Expenses covered by passive income" />
      <p className={hasEscaped(me) ? text.note : `${text.quiet} ${styles.extra}`}>
        {hasEscaped(me) ? 'You leave The Grind at the start of your next turn.' : 'Fill the bar to leave The Grind.'}
      </p>
      <p className={`${styles.month} ${styles.extra}`}>
        <span>Each payday</span>
        <span>{cashflow > 0 && '+'}{money(cashflow)}</span>
      </p>
    </div>
  )
}
