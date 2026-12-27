import type { Player, Quote } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { quoteFacts, withoutCover } from '../logic/insurance'
import type { ActionSender } from '../turn/useAction'
import styles from './Insurance.module.css'

interface Props extends ActionSender { quote: Quote; me: Player; open: boolean }

/** One quote: what it covers, what it does not, what it costs, and how it compares with paying your own way. */
export function CoverQuote({ quote, me, open, act, busy }: Props) {
  const afford = me.finances.cashflow >= quote.premium
  return (
    <div className={styles.cover}>
      <p><strong>{quote.name}.</strong> {quote.about} <span className={text.quiet}>{quote.print}</span></p>
      <FactList facts={quoteFacts(quote)} />
      <p className={text.body}>{withoutCover(quote, me)}</p>
      {open && afford && <Button disabled={busy} onClick={() => act({ type: 'insure' })}>Take cover for {money(quote.premium)} a month</Button>}
      {open && !afford && <p className={text.quiet}>That premium would leave you losing money every month.</p>}
      <p className={text.quiet}>Rolling turns it down.</p>
    </div>
  )
}
