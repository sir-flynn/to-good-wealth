import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { HobbyColumn } from '../hobby/HobbyColumn'
import { LettersButton } from '../letter/LettersButton'
import { balanceSheet, incomeLines, spendingLines } from '../logic/balanceSheet'
import { DEAR_LENDER, dearOwed } from '../logic/borrowing'
import { bandOf } from '../logic/credit'
import { bankShut } from '../logic/loans'
import { plural } from '../logic/words'
import { RowMoney } from '../rows/RowMoney'
import { AbroadColumn } from '../tax/AbroadColumn'
import { GainsFacts } from '../tax/GainsFacts'
import { HiddenColumn } from '../tax/HiddenColumn'
import { TaxToCome } from '../tax/TaxToCome'
import type { ActionSender } from '../turn/useAction'
import { Turnover } from '../vat/Turnover'
import { Owned } from '../works/Owned'
import { UpYourSleeve } from '../works/UpYourSleeve'
import styles from './Accounts.module.css'
import { Entry } from './Entry'
import { HeadlineProgress } from './HeadlineProgress'
import { Headlines } from './Headlines'
import { Lines } from './Lines'
import { LoanLine } from './LoanLine'
import { Payday } from './Month'
import { howSold, ownedInGrind } from './owning'
import { WayOn } from './WayOn'
import { Band, Part, Spread, useSplit } from './Page'

/** The part with every loan and its repayment. */
export const YOU_OWE = 'you-owe'

interface Props extends ActionSender { state: GameState; me: Player; /** Once the camera has gone to the dream. */ onShowDream?: () => void }

const OWNED = "Your assets. Property and businesses are at what similar ones sell for, companies that publish reports at today's share price, and other shares at what you paid. A buyer may offer more or less."
const OWED = 'Your liabilities. What you borrowed yourself can be repaid in steps of £1,000, the other loans only in full. A mortgage on something you bought is settled when you sell it, and what it pays you is what is left after the mortgage.'
const OUT_HERE = 'Everything you built came with you. Property, businesses and hotels are at what similar ones sell for, and shares at today\'s price. Before you roll you can do things up, so that they pay more, or sell them in a hurry, often for less than they are worth. There are no loans out here.'
const EACH_PAYDAY = 'The tax on it has been taken already. You get it each time you land on or pass a payday. What a thing pays is what is left after its mortgage. Sell it, and its part goes.'

const nothing = () => {}

/** The two pages that the book opens at: what every payday brings and takes, and what a player owns and owes. */
export const Accounts = (props: Props) => (props.me.ring === 'inner' ? <GrindAccounts {...props} /> : <GoodLifeAccounts {...props} />)

function GrindAccounts({ state, me, act, busy, onShowDream = nothing }: Props) {
  const { mortgages, owned, owed } = balanceSheet(state, me)
  const things = ownedInGrind(state, me)
  const shut = bankShut(state, me, 'repay')
  const sold = howSold({ holdings: me.holdings, companies: state.companies })
  const split = useSplit()
  const toLeave = <Band><HeadlineProgress state={state} me={me} onShowDream={onShowDream} /></Band> // under what was bought for it, or else beside the month
  return (
    <Spread
      left={(
        <Headlines state={state} me={me} onShowDream={onShowDream}>
          <div className={styles.besides}>
            <TaxToCome state={state} me={me} />
            <Turnover me={me} />
            <RowMoney state={state} me={me} />
            <LettersButton />
            <HobbyColumn state={state} me={me} act={act} busy={busy} />
          </div>
          {split && toLeave}
        </Headlines>
      )}
      right={(
        <>
          <Part title="What you own" about="You own" explain={OWNED} aside={<>Total with cash {money(owned)}</>}>
            {things.length > 0 ? <ul>{things.map(({ id, ...thing }) => <Entry key={id} {...thing} />)}</ul> : <p className={text.quiet}>Only your cash, so far.</p>}
            {sold && <p className={styles.sold}>{sold}</p>}
          </Part>
          <Part title="What you owe" about="You owe" explain={OWED} id={YOU_OWE} aside={owed > 0 && <>Total {money(owed)}</>}>
            {shut && me.loans.length > 0 && <p className={text.note}>{shut}</p>}
            {owed === 0 ? <p className={text.quiet}>Nothing at all.</p> : (
              <>
                <ul>
                  {me.loans.map((loan) => <LoanLine key={loan.id} loan={loan} me={me} canBank={!shut} act={act} busy={busy} />)}
                  {mortgages.count > 0 && <Entry picture="bill" label={me.loans.some(({ id }) => id === 'home') ? 'Other mortgages' : 'Mortgages'} detail={`On ${plural(mortgages.count, 'thing')} you own`} figure={money(mortgages.value)} unit="to repay" />}
                </ul>
                {dearOwed(me) > 0 && me.loans.length > 1 && <p className={text.quiet}>{DEAR_LENDER} has to be repaid before any other loan.</p>}
              </>
            )}
            {me.credit && <p className={text.quiet}>Credit score {me.credit.score}, {bandOf(me.credit.score).name}</p>}
          </Part>
          {split && <WaysOn pension={Boolean(me.pension)} />}
          {!split && toLeave}
        </>
      )}
    />
  )
}

/** On a phone, what else is kept for later, a press away. */
const WaysOn = ({ pension }: { pension: boolean }) => (
  <Part title={pension ? 'Pension and cover' : 'Cover'}><ul>{pension && <li><WayOn to="Pension" /></li>}<li><WayOn to="Cover" /></li></ul></Part>
)

function GoodLifeAccounts({ state, me, act, busy, onShowDream = nothing }: Props) {
  const { mortgages, owned } = balanceSheet(state, me)
  const { saves = 0, abroad } = me.taxes ?? {}
  const brings = [
    ...incomeLines(me),
    ...(saves ? [{ id: 'saves', label: 'Saved by planning', value: saves }] : []),
    ...(abroad?.brings ? [{ id: 'brings', label: 'Less tax, living abroad', value: abroad.brings }] : []),
  ]
  return (
    <Spread
      left={(
        <Headlines state={state} me={me} onShowDream={onShowDream}>
          <div data-beside>
            <Part title="Each payday, after tax" explain={EACH_PAYDAY}>
              <Payday brings={brings} takes={spendingLines(me)} income={me.finances.income}>
                <RowMoney state={state} me={me} />
                {Boolean(me.owing) && <p className={text.note}>You still owe {money(me.owing ?? 0)}. It comes out of your next payday.</p>}
              </Payday>
            </Part>
          </div>
          <LettersButton />
          <HiddenColumn state={state} me={me} act={act} busy={busy} />
          {abroad && <AbroadColumn abroad={abroad} state={state} me={me} act={act} busy={busy} />}
          {me.taxes && <GainsFacts taxes={me.taxes} />}
          <UpYourSleeve me={me} />
          <HobbyColumn state={state} me={me} act={act} busy={busy} />
        </Headlines>
      )}
      right={(
        <>
          <Part title="What you own" about="You own" explain={OUT_HERE} aside={<>Total with cash {money(owned)}</>}>
            {mortgages.count > 0 && <Lines lines={[{ id: 'mortgages', label: 'Of that, owed on mortgages', value: mortgages.value }]} />}
            <Owned state={state} me={me} act={act} busy={busy} />
          </Part>
        </>
      )}
    />
  )
}
