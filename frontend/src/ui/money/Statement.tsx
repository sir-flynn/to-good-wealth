import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { ReputationDetail } from '../fame/ReputationDetail'
import { InsuranceSection } from '../insurance/InsuranceSection'
import { bankOpen } from '../logic/loans'
import { InterestRates } from '../rates/InterestRates'
import { PensionResult } from '../pension/PensionResult'
import { PensionSection } from '../pension/PensionSection'
import { PartnerDetail } from '../romance/PartnerDetail'
import { useAction } from '../turn/useAction'
import { BalanceSheet } from './BalanceSheet'
import { BorrowForm } from './BorrowForm'
import { CreditScore } from './CreditScore'
import { GoodLifeProgress } from './GoodLifeProgress'
import { GrindProgress } from './GrindProgress'
import { IncomeAndExpenses } from './IncomeAndExpenses'
import { LoanRow } from './LoanRow'

interface Props { state: GameState; me: Player; onClose: () => void }

export function Statement({ state, me, onClose }: Props) {
  const { act, busy } = useAction()
  const canBank = bankOpen(state, me)
  return (
    <Dialog title="Your balance sheet" onClose={onClose}>
      <BalanceSheet state={state} me={me} />
      {me.ring === 'outer' ? (
        <Section title={me.fame ? 'Reputation' : 'Progress'}>{me.fame ? <ReputationDetail state={state} me={me} fame={me.fame} onShowDream={onClose} /> : <GoodLifeProgress state={state} me={me} onShowDream={onClose} />}<PensionResult me={me} /></Section>
      ) : (
        <>
          <p className={text.quiet}>Your job: {me.profession}</p>
          <Section title="Progress"><GrindProgress me={me} /></Section>
          <Section title="Every month"><IncomeAndExpenses me={me} /></Section>
          {state.rates && <Section title="Interest rates"><InterestRates rates={state.rates} me={me} canBank={canBank} act={act} busy={busy} /></Section>}
          {me.credit && <Section title="Credit score"><CreditScore me={me} credit={me.credit} /></Section>}
          <PensionSection me={me} open={canBank} act={act} busy={busy} />
          <Section title="Borrow and repay">
            {!canBank && <p className={text.quiet}>You can borrow and repay on your own turn.</p>}
            {me.loans.length === 0 && <p className={text.body}>You owe nothing.</p>}
            {me.loans.map((loan) => (
              <LoanRow key={loan.id} loan={loan} me={me} canBank={canBank} act={act} busy={busy} />
            ))}
            {canBank && <BorrowForm me={me} act={act} busy={busy} />}
          </Section>
        </>
      )}
      {me.partner && <Section title="The two of you"><PartnerDetail me={me} partner={me.partner} /></Section>}
      <InsuranceSection state={state} me={me} act={act} busy={busy} />
    </Dialog>
  )
}
