import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { grindProgress, hasEscaped } from '../logic/progress'
import styles from './Headlines.module.css'

/** How close a player is to leaving The Grind. How close they are to their dream is behind its picture. */
export function ToLeave({ me }: { me: Player }) {
  const { passive, expenses } = me.finances
  const share = grindProgress(me) * 100
  return (
    <div className={styles.progress}>
      <h3 className={styles.title}>To leave The Grind<Explain about="leaving The Grind">You are out once your passive income is more than your expenses. The bar shows how much of them it covers.</Explain></h3>
      <p className={hasEscaped(me) ? text.note : undefined}>{hasEscaped(me) ? 'You leave at the start of your next turn.' : 'Passive income has to be more than your expenses.'}</p>
      <span className={styles.paid} role="img" aria-label={`Expenses covered by passive income: ${Math.floor(share)}%`}><span style={{ width: `${share}%` }} /></span>
      <p className={styles.ends}><span><b>{money(passive)}</b> passive</span> {!hasEscaped(me) && <span>{money(expenses - passive + 1)} to go</span>} <span><b>{money(expenses)}</b> expenses</span></p>
    </div>
  )
}
