import type { GameState, Player } from '../../net/protocol'
import { Column, Columns } from '../common/Column'
import { canFix } from '../logic/rates'
import { BankRate } from '../rates/BankRate'
import { FixedDeal } from '../rates/FixedDeal'
import type { ActionSender } from '../turn/useAction'
import { BorrowForm } from './BorrowForm'
import { CreditScore } from './CreditScore'

interface Props extends ActionSender { state: GameState; me: Player; canBank: boolean }

const LIMIT = 'The bank checks that you could still pay every month if its rate went to 6%, the highest it ever goes, and your credit score slipped a band.'
const SCORE = 'How far the bank trusts you to pay it back. It looks at your habits at the start of each of your turns. Paying on time and clearing loans help. Being forced to borrow, asking again soon and borrowing nearly all you can afford do harm.'

/** A new loan, and the two things that set its price. */
export function Borrowing({ state: { rates }, me, canBank, act, busy }: Props) {
  return (
    <Columns>
      <Column title="Borrow" explain={LIMIT}><BorrowForm me={me} canBank={canBank} act={act} busy={busy} /></Column>
      {rates && <Column title="Interest rates"><BankRate rates={rates} me={me} /></Column>}
      {rates && canFix(rates, me) && <Column title="Fix your rate?"><FixedDeal rates={rates} me={me} canBank={canBank} act={act} busy={busy} /></Column>}
      {me.credit && <Column title="Credit score" explain={SCORE}><CreditScore me={me} credit={me.credit} /></Column>}
    </Columns>
  )
}
