import type { Player, Rates } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { bandOf } from '../logic/credit'
import { percent, rateRows, SHARE_BY_SCORE } from '../logic/rates'
import styles from './RateTable.module.css'

/** The bank's own rate, what the lender adds and what comes of it, for each loan that follows it, variable and fixed. */
export function RateTable({ rates, me }: { rates: Rates; me: Player }) {
  return (
    <>
      <table className={styles.table}>
        <thead><tr><th scope="col">Loan</th><th scope="col">Bank's rate</th><th scope="col">Lender adds</th><th scope="col">You pay</th></tr></thead>
        <tbody>
          {rateRows(rates, me).map(({ name, base, adds, pays, yours }) => (
            <tr key={name} className={yours ? undefined : styles.other}>
              <th scope="row">{name}</th><td>{percent(base)}</td><td>{percent(adds)}</td><td>{pays}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={text.quiet}>
        {me.credit ? `Your credit score is ${bandOf(me.credit.score).name}, which sets what is added to a bank loan.` : 'Your credit score sets what is added to a bank loan.'}
        <Explain about="the share a lender adds">{SHARE_BY_SCORE}</Explain>
      </p>
    </>
  )
}
