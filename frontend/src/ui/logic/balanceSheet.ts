import { money } from '../../net/money'
import type { GameState, Holding, Player } from '../../net/protocol'
import { stageName } from './companyStage'
import { plural, withArticle } from './words'

export interface SheetLine { id: string; label: string; detail?: string; value: number }
export interface BalanceSheet {
  /** Everything but cash, which is counted in `owned` and shown on its own. */
  assets: SheetLine[]
  /** What is still owed on the things in `assets`, and settled when they are sold. */
  mortgages: { count: number; value: number }
  owned: number
  owed: number
  netWorth: number
}

const total = (lines: { value: number }[]) => lines.reduce((sum, { value }) => sum + value, 0)

function describe({ kind, price, qty, cashflow, mortgage, stage }: Holding): string {
  return [
    kind === 'shares' && `${qty.toLocaleString('en-GB')} ${qty === 1 ? 'share' : 'shares'} at ${money(price)}`,
    kind === 'business' && stageName(stage),
    cashflow < 0 ? `costs ${money(-cashflow)} a month` : cashflow > 0 ? `${money(cashflow)} a month` : kind !== 'shares' && 'no income',
    mortgage > 0 && `${money(mortgage)} mortgage`,
  ].filter(Boolean).join(', ')
}

export const holdingLine = (holding: Holding): SheetLine => ({
  id: holding.id, label: holding.name, detail: capital(describe(holding)), value: (holding.worth || holding.price) * holding.qty,
})

function assetsOf(state: GameState, me: Player): SheetLine[] {
  // Everything from The Grind was left behind at the gate.
  if (me.ring === 'outer') {
    return state.outer.flatMap(({ ownerId, label, income = 0, price = 0 }, i) =>
      ownerId === me.id ? [{ id: `stake-${i}`, label, detail: `${money(income)} each payday`, value: price }] : [])
  }
  return [
    ...(me.home ? [{ id: 'home', label: 'Your home', detail: 'Pays you nothing', value: me.home }] : []),
    ...me.holdings.map(holdingLine),
    ...(me.pension?.pot ? [{ id: 'pension', label: 'Pension pot', detail: 'Locked until you leave The Grind', value: me.pension.pot }] : []),
  ]
}

const capital = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`

/** What a player owns and owes, with shares at the price paid and the rest at what similar ones sell for. */
export function balanceSheet(state: GameState, me: Player): BalanceSheet {
  const inGrind = me.ring === 'inner'
  const assets = assetsOf(state, me)
  const mortgaged = inGrind ? me.holdings.filter(({ mortgage }) => mortgage > 0) : []
  const mortgages = { count: mortgaged.length, value: mortgaged.reduce((sum, { mortgage }) => sum + mortgage, 0) }
  const owned = me.cash + total(assets)
  const owed = mortgages.value + (inGrind ? me.loans.reduce((sum, { balance }) => sum + balance, 0) : 0)
  return { assets, mortgages, owned, owed, netWorth: owned - owed }
}

const line = (id: string, label: string, value: number, detail?: string): SheetLine => ({ id, label, detail, value })

/** A job as it reads inside a sentence. Initials, such as GP, keep their capitals. */
const jobName = (job: string) => (job === job.toUpperCase() ? job : job.toLowerCase())

/** What each payday brings, by where it comes from. */
export function incomeLines(state: GameState, me: Player): SheetLine[] {
  if (me.ring === 'inner') return [line('salary', `Salary as ${withArticle(jobName(me.profession))}`, me.salary), line('passive', 'Passive income', me.finances.passive)]
  const stakes = state.outer.filter(({ ownerId }) => ownerId === me.id)
  const theirs = stakes.reduce((sum, { income = 0 }) => sum + income, 0)
  return [line('living', 'The Good Life', me.outerIncome - theirs), ...(stakes.length ? [line('stakes', plural(stakes.length, 'hotel stake'), theirs)] : [])]
}

/** What each payday takes. Loans come to one line here, because each is listed with what is owed on it. */
export function spendingLines(me: Player): SheetLine[] {
  const hotel = me.residency?.months.length ? [line('hotel', me.residency.place.name, me.residency.cost, 'Until you check out')] : []
  if (me.ring === 'outer') return hotel
  const { partner } = me
  const premiums = (me.insurance?.policies ?? []).filter(({ left }) => left > 0).reduce((sum, { premium }) => sum + premium, 0)
  const payments = me.loans.reduce((sum, { payment }) => sum + payment, 0)
  return [
    line('tax', 'Tax', me.tax),
    line('costs', 'Living costs', me.living),
    ...(me.children > 0 ? [line('children', plural(me.children, 'child', 'children'), me.children * me.perChild)] : []),
    ...(partner?.monthly ? [line('partner', partner.monthly < 0 ? `Shared with ${partner.name}` : `${partner.name}'s tastes`, partner.monthly)] : []),
    ...(payments > 0 ? [line('loans', 'Loan payments', payments)] : []),
    ...(premiums > 0 ? [line('insurance', 'Insurance', premiums)] : []),
    ...hotel,
  ]
}
