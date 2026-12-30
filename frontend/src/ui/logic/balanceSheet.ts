import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
import type { GameState, Holding, Player } from '../../net/protocol'
import { stageName } from './companyStage'
import { aboutOwned, ownedOutHere, worthToday } from './owning'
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
  if (me.ring === 'outer') return [...ownedOutHere(me).map((holding) => ownedLine(state, holding)), ...restOutHere(me)]
  return [
    ...(me.home ? [{ id: 'home', label: 'Your home', detail: 'Pays you nothing', value: me.home }] : []),
    ...me.holdings.map(holdingLine),
    ...(me.ministry?.pot ? [{ id: 'aside', label: 'Set aside for tax', detail: 'Only the Ministry can have it', value: me.ministry.pot }] : []),
    ...(me.pension?.pot ? [{ id: 'pension', label: 'Pension pot', detail: 'Locked until you leave The Grind', value: me.pension.pot }] : []),
  ]
}

/** The same for something in The Good Life, where shares are at today's price too. */
export const ownedLine = (state: GameState, holding: Holding): SheetLine => ({
  id: holding.id, label: holding.name, detail: aboutOwned(state, holding), value: worthToday(state, holding),
})

/** What a player has in The Good Life that neither pays them nor can be sold. */
export const restOutHere = (me: Player): SheetLine[] => [
  ...(me.home ? [{ id: 'home', label: 'Your home', detail: 'Yours outright. It pays nothing, and is not for sale', value: me.home }] : []),
  ...(me.reserved && !hasDream(me) ? [{ id: 'reserved', label: 'Put down on your dream', detail: 'Part of its price', value: me.reserved }] : []),
]

export const capital = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`

/** What a player owns and owes, at what similar things sell for. In The Grind, shares from cards are at the price paid. */
export function balanceSheet(state: GameState, me: Player): BalanceSheet {
  const assets = assetsOf(state, me)
  const mortgaged = me.holdings.filter(({ mortgage }) => mortgage > 0)
  const mortgages = { count: mortgaged.length, value: mortgaged.reduce((sum, { mortgage }) => sum + mortgage, 0) }
  const owned = me.cash + total(assets)
  const owed = mortgages.value + (me.ring === 'inner' ? me.loans.reduce((sum, { balance }) => sum + balance, 0) : 0)
  return { assets, mortgages, owned, owed, netWorth: owned - owed }
}

const line = (id: string, label: string, value: number, detail?: string): SheetLine => ({ id, label, detail, value })

/** A job as it reads inside a sentence. Initials, such as GP, keep their capitals. */
const jobName = (job: string) => (job === job.toUpperCase() ? job : job.toLowerCase())

/** What each payday brings, by where it comes from. */
export function incomeLines(me: Player): SheetLine[] {
  if (me.ring === 'inner') return [line('salary', `Salary as ${withArticle(jobName(me.profession))}`, me.salary), line('passive', 'Passive income', me.finances.passive), ...(me.hobby?.brings ? [line('hobby', 'Honey', me.hobby.brings, 'Pocket money, which gets nobody out of The Grind')] : [])]
  const owned = ownedOutHere(me)
  const pays = (kind: Holding['kind'], label: (count: number) => string) => {
    const these = owned.filter((holding) => holding.kind === kind)
    return these.length ? [line(kind, label(these.length), these.reduce((sum, { cashflow }) => sum + cashflow, 0))] : []
  }
  const things = [
    ...pays('property', (count) => plural(count, 'property', 'properties')),
    ...pays('business', (count) => plural(count, 'business', 'businesses')),
    ...pays('hotel', (count) => plural(count, 'hotel stake')),
    ...pays('shares', () => 'Shares'),
  ]
  // A pension is the only thing that pays without being owned.
  const rest = me.outerIncome - total(things)
  const { pays: dreamPays = 0, paysFor = 'Your dream' } = me.dreamLife ?? {}
  return [...things, ...(rest || !things.length ? [line('rest', me.pension?.own ? 'Pension' : 'The Good Life', rest)] : []), ...(dreamPays > 0 ? [line('dream', paysFor, dreamPays, 'From your dream')] : [])]
}

/** What each payday takes. Loans come to one line here, because each is listed with what is owed on it. */
export function spendingLines(me: Player): SheetLine[] {
  const hotel = me.residency?.months.length ? [line('hotel', me.residency.place.name, me.residency.cost, 'Until you check out')] : []
  const { pays: dreamPays = 0, paysFor = 'Your dream' } = me.dreamLife ?? {}
  if (me.ring === 'outer') return [...hotel, ...(dreamPays < 0 ? [line('dream', paysFor, -dreamPays, 'For your dream')] : []), ...(me.taxes?.abroad ? [line('abroad', 'Living abroad', me.taxes.abroad.costs)] : [])]
  const { partner } = me
  const premiums = (me.insurance?.policies ?? []).filter(({ left }) => left > 0).reduce((sum, { premium }) => sum + premium, 0)
  const payments = me.loans.reduce((sum, { payment }) => sum + payment, 0)
  return [
    line('tax', 'Tax on your wages', me.tax),
    line('costs', 'Living costs', me.living),
    ...(me.children > 0 ? [line('children', plural(me.children, 'child', 'children'), me.children * me.perChild)] : []),
    ...(partner?.monthly ? [line('partner', partner.monthly < 0 ? `Shared with ${partner.name}` : `${partner.name}'s tastes`, partner.monthly)] : []),
    ...(payments > 0 ? [line('loans', 'Loan payments', payments)] : []),
    ...(premiums > 0 ? [line('insurance', 'Insurance', premiums)] : []),
    ...hotel,
    ...(me.hobby ? [line('hobby', me.hobby.name, me.hobby.monthly - (me.hobby.saves ?? 0), me.hobby.saves ? `After ${money(me.hobby.saves)} off your food` : 'Until you give it up')] : []),
  ]
}
