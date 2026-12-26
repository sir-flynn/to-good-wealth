import type { Credit, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Explain } from '../common/Explain'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { bandOf, bankAdvice, creditWorth, nextBand, recentMarks, TOP_SCORE } from '../logic/credit'
import { LOAN_STEP, monthlyPayment } from '../logic/loans'
import sheet from './BalanceSheet.module.css'
import styles from './Row.module.css'

const signed = (change: number) => (change > 0 ? `+${change}` : change === 0 ? 'No change' : `-${-change}`)

/** The score, what it does to the price of borrowing, and what moved it. */
export function CreditScore({ me, credit }: { me: Player; credit: Credit }) {
  const advice = bankAdvice(me)
  const worth = creditWorth(me)
  return (
    <div className={styles.form}>
      <p className={styles.row}>
        <span>
          <span>
            <strong>{bandOf(credit.score).name}</strong>
            <Explain about="a credit score">
              How far the bank trusts you to pay it back. It looks at your habits once, at the start of each of your turns. Paying on time and clearing loans help. Being forced to borrow, asking again soon and borrowing nearly all you can afford do harm.
            </Explain>
          </span>
          <span className={text.quiet}>Each {money(LOAN_STEP)} from the bank costs you {money(monthlyPayment(me, LOAN_STEP))} a month</span>
        </span>
        <span className={`${text.figure} ${styles.amount}`}>{credit.score}</span>
      </p>
      <ProgressBar value={credit.score / TOP_SCORE} label="Credit score" />
      {worth && <p className={text.note}>{worth}</p>}
      <p className={text.quiet}>{nextBand(me)}</p>
      {advice && <p className={text.quiet}>{advice}</p>}
      {credit.marks.length > 0 && (
        <ul aria-label="What moved your score">
          {recentMarks(credit).map(({ key, change, why }) => (
            <li key={key} className={sheet.line}>
              <span className={text.quiet}>{why}</span>
              <span className={sheet.amount}>{signed(change)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
