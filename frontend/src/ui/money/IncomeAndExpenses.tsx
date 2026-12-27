import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { FactList, type Fact } from '../common/FactList'
import { plural } from '../logic/words'

export function IncomeAndExpenses({ me }: { me: Player }) {
  const { passive, income, expenses, cashflow, pension = 0 } = me.finances
  const spending: Fact[] = [
    { label: 'Tax', value: money(me.tax), explain: 'Taken from your salary before you see it. In this game it stays the same all the way through.' },
    { label: 'Living costs', value: money(me.living), explain: 'Rent, food, heating and everything else it takes to be you for a month.' },
    ...(me.children > 0 ? [{ label: plural(me.children, 'child', 'children'), value: money(me.children * me.perChild) }] : []),
    ...(me.partner?.monthly ? [{ label: me.partner.monthly < 0 ? `Shared with ${me.partner.name}` : `${me.partner.name}'s tastes`, value: money(me.partner.monthly), explain: me.partner.monthly < 0 ? 'Two people who are careful share one rent and one boiler, so you each spend less.' : 'Your partner likes nice things. It is part of what you spend each month now.' }] : []),
    ...me.loans.map((loan) => ({ label: `${loan.name} payment`, value: money(loan.payment) })),
    ...(me.insurance?.policies ?? []).filter(({ left }) => left > 0).map(({ name, premium }) => ({ label: name, value: money(premium), explain: 'Your insurance premium, until the last payment is made.' })),
    ...(me.residency?.months.length ? [{ label: me.residency.place.name, value: money(me.residency.cost), explain: 'Your hotel. It comes out of every payday until you check out, which you can do at the start of your turn.' }] : []),
  ]
  const saved: Fact[] = pension > 0 ? [{ label: 'Into your pension', value: money(pension), explain: 'Not an expense, because it is still yours. It does not count against you when you leave The Grind, but you cannot spend it until then.' }] : []
  return (
    <>
      <FactList
        facts={[
          { label: 'Salary', value: money(me.salary), explain: 'What your job pays each month. It stops the day you leave The Grind, so it does not count towards getting out.' },
          { label: 'Passive income', value: money(passive), explain: 'What your assets pay you each month, whether or not you go to work. When it is more than your expenses, you are free.' },
          { label: 'Income', value: money(income), strong: true },
        ]}
      />
      <FactList facts={[...spending, { label: 'Expenses', value: money(expenses), strong: true, explain: 'Everything that goes out each month. Clearing a loan brings this down, which gets you out of The Grind sooner.' }]} />
      <FactList facts={[...saved, { label: 'Left over each payday', value: money(cashflow), strong: true, explain: 'Income minus expenses, and minus anything that goes into your pension. This is added to your cash each time you land on or pass a payday.' }]} />
    </>
  )
}
