import { money } from '../../net/money'
import type { Player, Rates } from '../../net/protocol'
import { Button } from '../common/Button'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { ratedPayments } from '../logic/loans'
import { choices, percent } from '../logic/rates'
import { plural } from '../logic/words'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { rates: Rates; me: Player; canBank: boolean }

/** The choice to fix while there is one: what each way would cost a month. */
export function FixedDeal({ rates, me, canBank, act, busy }: Props) {
  return (
    <>
      <p className={text.quiet}>What you would pay each month:</p>
      <FactList facts={choices(rates, me)} />
      {canBank && (
        <Button disabled={busy} onClick={() => act({ type: 'fix' })}>
          Fix at {percent(rates.fix)} for {money(ratedPayments(me, rates.fix))} a month
        </Button>
      )}
      <p className={text.quiet}>
        {canBank ? 'Do nothing to stay variable.' : 'You can fix on your own turn.'} Fixing lasts {plural(rates.dealsIn, 'round')} and
        covers new bank loans too. You can still repay at any time.
      </p>
      {canBank && <p className={text.quiet}>It also teaches you to plan for bad months, so if you own hotels later, their guests will be a smaller worry.</p>}
    </>
  )
}
