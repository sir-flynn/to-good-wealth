import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Column } from '../common/Column'
import text from '../common/text.module.css'
import { balanceSheet, incomeLines, spendingLines } from '../logic/balanceSheet'
import { DEAR_LENDER, dearOwed } from '../logic/borrowing'
import { HobbyColumn } from '../hobby/HobbyColumn'
import { LettersButton } from '../letter/LettersButton'
import { bandOf } from '../logic/credit'
import { bankShut } from '../logic/loans'
import { plural } from '../logic/words'
import type { ActionSender } from '../turn/useAction'
import { RowMoney } from '../rows/RowMoney'
import { AbroadColumn } from '../tax/AbroadColumn'
import { GainsFacts } from '../tax/GainsFacts'
import { HiddenColumn } from '../tax/HiddenColumn'
import { TaxToCome } from '../tax/TaxToCome'
import { Turnover } from '../vat/Turnover'
import { Owned } from '../works/Owned'
import { UpYourSleeve } from '../works/UpYourSleeve'
import styles from './Accounts.module.css'
import { Line, Lines, Total } from './Lines'
import { LoanLine } from './LoanLine'

/** The part with every loan and its repayment. */
export const YOU_OWE = 'you-owe'

interface Props extends ActionSender { state: GameState; me: Player }

const OWNED = "Your assets. Property and businesses are at what similar ones sell for, companies that publish reports at today's share price, and other shares at what you paid. A buyer may offer more or less."
const OWED = 'Your liabilities. What you borrowed yourself can be repaid in steps of £1,000, the other loans only in full. A mortgage on something you bought is settled when you sell it, and what it pays you is what is left after the mortgage.'
const COMING_IN = 'Your salary stops the day you leave The Grind. Passive income is what your assets pay you, whether or not you go to work. When it is more than your expenses, you are free.'
const GOING_OUT = 'The tax on your wages never changes, and is taken before you see them. Living costs are rent, food, heating and the rest. Clearing a loan brings expenses down, which gets you out of The Grind sooner. A pension is not an expense, because the money is still yours.'
const OUT_HERE = 'Everything you built came with you. Property, businesses and hotels are at what similar ones sell for, and shares at today\'s price. Before you roll you can do things up, so that they pay more, or sell them in a hurry, often for less than they are worth. There are no loans out here.'
const EACH_PAYDAY = 'The tax on it has been taken already. You get it each time you land on or pass a payday. What a thing pays is what is left after its mortgage. Sell it, and its part goes.'

/** What comes in beside what goes out, and what a player owes beside what they own. The month comes first, because it is short and wanted most. */
export function Accounts(props: Props) {
  return props.me.ring === 'inner' ? <GrindAccounts {...props} /> : <GoodLifeAccounts {...props} />
}

function GrindAccounts({ state, me, act, busy }: Props) {
  const { assets, mortgages, owned, owed } = balanceSheet(state, me)
  const { income, expenses, pension = 0 } = me.finances
  const shut = bankShut(state, me, 'repay')
  return (
    <div className={styles.grind}>
      <div className={styles.month}>
        <Column title="Comes in" explain={COMING_IN}>
          <Lines lines={incomeLines(me)} />
          <Total label="Income" value={income} />
          <Turnover me={me} />
        </Column>
        <Column title="Goes out" explain={GOING_OUT}>
          <Lines lines={spendingLines(me)} />
          <Total label="Expenses" value={expenses} />
          {pension > 0 && <Lines lines={[{ id: 'pension', label: 'Into your pension', value: pension }]} />}
          <TaxToCome state={state} me={me} />
          <LettersButton />
        </Column>
      </div>
      <Column title="You owe" explain={OWED} id={YOU_OWE}>
        {shut && me.loans.length > 0 && <p className={text.note}>{shut}</p>}
        {owed === 0 ? <p className={text.quiet}>Nothing at all.</p> : (
          <>
            <ul>
              {me.loans.map((loan) => <LoanLine key={loan.id} loan={loan} me={me} canBank={!shut} act={act} busy={busy} />)}
              {mortgages.count > 0 && <Line label={me.loans.some(({ id }) => id === 'home') ? 'Other mortgages' : 'Mortgages'} detail={`On ${plural(mortgages.count, 'thing')} you own`} value={mortgages.value} />}
            </ul>
            <Total label="Total" value={owed} />
            {dearOwed(me) > 0 && me.loans.length > 1 && <p className={text.quiet}>{DEAR_LENDER} has to be repaid before any other loan.</p>}
          </>
        )}
        {me.credit && <p className={text.quiet}>Credit score {me.credit.score}, {bandOf(me.credit.score).name}</p>}
      </Column>
      <HobbyColumn state={state} me={me} act={act} busy={busy} />
      <Column title="You own" explain={OWNED}>
        {assets.length > 0 ? <Lines lines={assets} /> : <p className={text.quiet}>Only your cash, so far.</p>}
        <Total label="Total with cash" value={owned} />
      </Column>
    </div>
  )
}

function GoodLifeAccounts({ state, me, act, busy }: Props) {
  const { mortgages, owned } = balanceSheet(state, me)
  const spending = spendingLines(me)
  return (
    <div className={styles.goodLife}>
      <Column title="You own" explain={OUT_HERE}>
        <Owned state={state} me={me} act={act} busy={busy} />
        <Total label="Total with cash" value={owned} />
        {mortgages.count > 0 && <Lines lines={[{ id: 'mortgages', label: 'Of that, owed on mortgages', value: mortgages.value }]} />}
      </Column>
      <div className={styles.beside}>
        <Column title="Each payday, after tax" explain={EACH_PAYDAY}>
          <Lines lines={incomeLines(me)} />
          {Boolean(me.taxes?.saves) && <Lines lines={[{ id: 'saves', label: 'Saved by planning', value: me.taxes?.saves ?? 0 }]} />}
          {Boolean(me.taxes?.abroad?.brings) && <Lines lines={[{ id: 'brings', label: 'Less tax, living abroad', value: me.taxes?.abroad?.brings ?? 0 }]} />}
          <Total label="Income" value={me.finances.income} />
          {spending.length > 0 && <Lines lines={spending.map((line) => ({ ...line, value: -line.value }))} />}
          <RowMoney state={state} me={me} />
          {Boolean(me.owing) && <p className={text.note}>You still owe {money(me.owing ?? 0)}. It comes out of your next payday.</p>}
        </Column>
        <LettersButton />
        <HiddenColumn state={state} me={me} act={act} busy={busy} />
        {me.taxes?.abroad && <AbroadColumn abroad={me.taxes.abroad} state={state} me={me} act={act} busy={busy} />}
        {me.taxes && <GainsFacts taxes={me.taxes} />}
        <UpYourSleeve me={me} />
        <HobbyColumn state={state} me={me} act={act} busy={busy} />
      </div>
    </div>
  )
}
