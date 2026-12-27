import type { Player, Rates } from '../../net/protocol'
import { canFix } from '../logic/rates'
import type { ActionSender } from '../turn/useAction'
import { BankRate } from './BankRate'
import { FixedDeal } from './FixedDeal'

interface Props extends ActionSender { rates: Rates; me: Player; canBank: boolean }

/** The bank's rate, then the choice to fix while there is one. */
export const InterestRates = (props: Props) => (
  <>
    <BankRate rates={props.rates} me={props.me} />
    {canFix(props.rates, props.me) && <FixedDeal {...props} />}
  </>
)
