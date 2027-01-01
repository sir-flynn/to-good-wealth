import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { DEAR_LENDER } from '../logic/borrowing'
import { dearLoans } from '../logic/dearHindsight'
import { lendersShut } from '../logic/loans'
import { canFix } from '../logic/rates'
import { BankRate } from '../rates/BankRate'
import { FixedDeal } from '../rates/FixedDeal'
import { Remortgaging } from '../remortgage/Remortgaging'
import type { ActionSender } from '../turn/useAction'
import { BorrowForm } from './BorrowForm'
import { CreditScore } from './CreditScore'
import { DearLoans } from './DearLoans'
import { Part } from '../table/Pages'
import { Spread } from './Page'
import { RepayLink } from './RepayLink'

interface Props extends ActionSender { state: GameState; me: Player; canBank: boolean }

const LIMIT = 'The bank checks that you could still pay every month if its rate went to 6%, the highest it ever goes, and your credit score slipped a band. One Question Loans checks nothing but your salary, and lends up to three months of it. What you pay either of them each month is only the cost: you owe the whole loan until you repay it. You can borrow more than you can pay for each month. The rest then comes out of your savings, for as long as they last.'
const REMORTGAGE = 'You swap your mortgage for a bigger one, and the difference arrives as cash. The fee is taken from the whole new mortgage, not only the extra, so a small amount costs nearly as much as a large one. It helps if the cash buys something that pays you more than the extra costs. The mortgage can still only be repaid in full.'
const SCORE = 'How far the bank trusts you to pay it back. It looks at your habits at the start of each of your turns. Paying on time and clearing loans help. Being forced to borrow, asking again soon and borrowing nearly all you can afford do harm.'

/** A new loan or a bigger mortgage, and the two things that set the price of borrowing. */
export function Borrowing({ state, me, canBank, act, busy }: Props) {
  const { rates } = state
  const shut = lendersShut(state, me)
  const lends = canBank && !state.closing
  return (
    <Spread
      left={(
        <>
          {shut && <p className={text.note}>{shut}</p>}
          <Part title="Borrow" explain={LIMIT}><BorrowForm me={me} canBank={lends} act={act} busy={busy} /><RepayLink me={me} /></Part>
          {dearLoans(me).length > 0 && <Part title={DEAR_LENDER}><DearLoans me={me} /></Part>}
          {me.remortgages && <Part title="Remortgage" explain={REMORTGAGE}><Remortgaging remortgages={me.remortgages} me={me} canBank={lends} act={act} busy={busy} /></Part>}
        </>
      )}
      right={(rates || me.credit) && (
        <>
          {rates && canFix(rates, me) && <Part title="Fix your rate?"><FixedDeal rates={rates} me={me} canBank={canBank} act={act} busy={busy} /></Part>}
          {rates && <Part title="Interest rates"><BankRate rates={rates} me={me} /></Part>}
          {me.credit && <Part title="Credit score" explain={SCORE}><CreditScore me={me} credit={me.credit} /></Part>}
        </>
      )}
      picture="kind:bill"
    />
  )
}
