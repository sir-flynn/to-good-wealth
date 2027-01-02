import type { Player, Quote } from '../../net/protocol'
import { money } from '../../net/money'
import { BuyButton } from '../afford/BuyButton'
import { CashAgainst } from '../afford/CashAgainst'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { coverWorth, quoteFacts } from '../logic/insurance'
import type { ActionSender } from '../turn/useAction'
import styles from './Insurance.module.css'

interface Props extends ActionSender { quote: Quote; me: Player; open: boolean }

/** One quote: what it covers, what it does not, what it costs, and how it compares with paying your own way. */
export function CoverQuote({ quote, me, open, act, busy }: Props) {
  const spare = me.finances.cashflow
  const short = quote.premium - spare
  return (
    <div className={styles.cover}>
      <p><strong>{coverWorth(quote, me)}</strong></p>
      <p><strong>{quote.name}.</strong> {quote.about} <span className={text.quiet}>{quote.print}</span></p>
      <FactList facts={quoteFacts(quote)} />
      <p className={text.quiet}>Rolling turns it down.</p>
      {open && short > 0 && (
        <>
          <CashAgainst has={`Each payday leaves you ${money(spare)}`} have={spare} need={quote.premium} />
          <p className={text.quiet}>That premium would leave you losing money every month. A loan would not help, as it costs you every month too.</p>
        </>
      )}
      {open && (
        <BuyButton lacking={short > 0 ? `${money(short)} a month short` : null} disabled={busy} onClick={() => act({ type: 'insure' })}>
          Take cover for {money(quote.premium)} a month
        </BuyButton>
      )}
    </div>
  )
}
