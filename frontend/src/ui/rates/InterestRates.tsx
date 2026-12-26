import { money } from '../../net/money'
import type { Player, Rates } from '../../net/protocol'
import { Button } from '../common/Button'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { ratedPayments } from '../logic/loans'
import { canFix, choices, clues, dealHindsight, decisionHeadline, owes, percent, rateFacts } from '../logic/rates'
import { plural } from '../logic/words'
import type { ActionSender } from '../turn/useAction'
import styles from './InterestRates.module.css'

interface Props extends ActionSender { rates: Rates; me: Player; canBank: boolean }

/** What borrowing costs, where it may be heading, and the choice to fix while there is one. */
export function InterestRates({ rates, me, canBank, act, busy }: Props) {
  const { last, forecast, offer, fix, dealsIn } = rates
  return (
    <div className={styles.rates}>
      {me.lastDeal && <p className={text.note}>{dealHindsight(me.lastDeal)}</p>}
      <FactList facts={rateFacts(rates, me)} />
      {last && (
        <div>
          <p><strong>Last decision: {decisionHeadline(last).toLowerCase()}</strong></p>
          <p className={text.quiet}>{last.title}. {last.body}</p>
        </div>
      )}
      {offer && forecast && (
        <div>
          <p><strong>The forecast: {forecast.title.toLowerCase()}</strong></p>
          <p className={text.quiet}>{forecast.body}</p>
          <FactList facts={clues(forecast)} />
        </div>
      )}
      {canFix(rates, me) ? (
        <>
          <p className={text.body}>What you would pay each month:</p>
          <FactList facts={choices(rates, me)} />
          {canBank && (
            <Button disabled={busy} onClick={() => act({ type: 'fix' })}>
              Fix at {percent(fix)} for {money(ratedPayments(me, fix))} a month
            </Button>
          )}
          <p className={text.quiet}>
            {canBank ? 'Do nothing to stay variable.' : 'You can fix on your own turn.'} A fixed deal lasts {plural(dealsIn, 'round')} and
            also covers anything new you borrow from the bank. You can still repay whenever you like.
          </p>
        </>
      ) : (
        owes(me) && (
          <p className={text.quiet}>
            {me.fixed ? 'Your fixed deal ends' : 'Fixed deals are next on offer'} in {plural(dealsIn, 'round')}.
          </p>
        )
      )}
    </div>
  )
}
