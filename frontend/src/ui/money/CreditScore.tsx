import type { Credit, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Explain } from '../common/Explain'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { bandOf, bankAdvice, creditWorth, nextBand, recentMarks, TOP_SCORE } from '../logic/credit'
import { LOAN_STEP, monthlyPayment } from '../logic/loans'
import styles from './CreditScore.module.css'

const signed = (change: number) => (change > 0 ? `+${change}` : change === 0 ? 'No change' : `-${-change}`)

/** The score, what it does to the price of borrowing, and what moved it. */
export function CreditScore({ me, credit }: { me: Player; credit: Credit }) {
  const advice = bankAdvice(me)
  const worth = creditWorth(me)
  return (
    <>
      <div className={styles.score}>
        <p className={styles.line}><strong>{bandOf(credit.score).name}</strong><span className={text.figure}>{credit.score}</span></p>
        <ProgressBar value={credit.score / TOP_SCORE} label="Credit score" />
      </div>
      <p>{money(monthlyPayment(me, LOAN_STEP))} a month for each {money(LOAN_STEP)} from the bank</p>
      {worth && <p className={text.note}>{worth}</p>}
      <p className={text.quiet}>{nextBand(me)}</p>
      {advice && <p className={text.quiet}>{advice}</p>}
      {credit.marks.length > 0 && (
        <ul aria-label="What moved your score">
          {recentMarks(credit).map(({ key, change, why, more }) => (
            <li key={key}>
              <p className={`${styles.line} ${styles.mark}`}>
                <span>{why}{more && <Explain about={`behind: ${why}`}>{more}</Explain>}</span>
                <span className={styles.change}>{signed(change)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
