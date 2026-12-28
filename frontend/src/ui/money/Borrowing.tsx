import type { GameState, Player } from '../../net/protocol'
import { Column, Columns } from '../common/Column'
import { canFix } from '../logic/rates'
import { BankRate } from '../rates/BankRate'
import { FixedDeal } from '../rates/FixedDeal'
import { Remortgaging } from '../remortgage/Remortgaging'
import type { ActionSender } from '../turn/useAction'
import { BorrowForm } from './BorrowForm'
import { CreditScore } from './CreditScore'

interface Props extends ActionSender { state: GameState; me: Player; canBank: boolean }

const LIMIT = 'The bank checks that you could still pay every month if its rate went to 6%, the highest it ever goes, and your credit score slipped a band.'
const REMORTGAGE = 'You swap your mortgage for a bigger one, and the difference arrives as cash. The fee is taken from the whole new mortgage, not only the extra, so a small amount costs nearly as much as a large one. It helps if the cash buys something that pays you more than the extra costs. The mortgage can still only be repaid in full.'
const SCORE = 'How far the bank trusts you to pay it back. It looks at your habits at the start of each of your turns. Paying on time and clearing loans help. Being forced to borrow, asking again soon and borrowing nearly all you can afford do harm.'

/** A new loan or a bigger mortgage, and the two things that set the price of borrowing. */
export function Borrowing({ state: { rates }, me, canBank, act, busy }: Props) {
  return (
    <Columns>
      <Column title="Borrow" explain={LIMIT}><BorrowForm me={me} canBank={canBank} act={act} busy={busy} /></Column>
      {me.remortgages && <Column title="Remortgage" explain={REMORTGAGE}><Remortgaging remortgages={me.remortgages} me={me} canBank={canBank} act={act} busy={busy} /></Column>}
      {rates && <Column title="Interest rates"><BankRate rates={rates} me={me} /></Column>}
      {rates && canFix(rates, me) && <Column title="Fix your rate?"><FixedDeal rates={rates} me={me} canBank={canBank} act={act} busy={busy} /></Column>}
      {me.credit && <Column title="Credit score" explain={SCORE}><CreditScore me={me} credit={me.credit} /></Column>}
    </Columns>
  )
}
