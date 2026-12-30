import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { sheetTabs } from '../logic/sheetTabs'
import { holding, player, state } from '../logic/testState'
import { OpenedPanel } from '../OpenedPanel'
import { Statement } from './Statement'

const loans = [
  { id: 'car', name: 'Car finance', balance: 2400, payment: 96 },
  { id: 'student', name: 'Student loan', balance: 31_000, payment: 180 },
  { id: 'bank', name: 'Bank loan', balance: 5000, payment: 500 },
]
const credit = { score: 500, saved: 0, proven: true, cooling: 0, marks: [] }
const pension = { rate: 0, pot: 0, own: 0, employer: 0, years: 0, growth: 0 }
const partner = { name: 'Kit', job: 'vet', status: 'seeing' as const, since: 1, clues: ['Kit mends coats.'], wedding: 0 }
const fame = { reputation: 40, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 1, past: [] }

const markup = (me: Player, patch: Partial<GameState> = {}) => renderToStaticMarkup(<Statement state={state([me], { phase: 'roll', ...patch })} me={me} onClose={() => {}} />)
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const times = (page: string, what: string) => page.split(what).length - 1

it('groups what there is for each stage of the game', () => {
  expect(sheetTabs(player())).toEqual(['Accounts', 'Borrowing', 'Pension and cover'])
  expect(sheetTabs(player({ partner }))).toEqual(['Accounts', 'Borrowing', 'Pension and cover', 'Partner'])
  expect(sheetTabs(player({ ring: 'outer' }))).toEqual(['Accounts'])
  expect(sheetTabs(player({ ring: 'outer', fame, partner, pension: { ...pension, sooner: 900 } }))).toEqual(['Accounts', 'Reputation', 'Looking back', 'Partner'])
})

it('lists each loan once, with its repayment', () => {
  const page = markup(player({ loans, credit, pension, cash: 3000, holdings: [holding()] }))
  const read = words(page)
  for (const { name } of loans) expect(times(read, name)).toBe(1)
  for (const amount of ['£2,400', '£31,000', '£5,000', '£96 a month', '£180 a month']) expect(times(read, amount)).toBe(1)
  expect(page).toContain('aria-label="Repay Car finance, £2,400, and save £96 a month"')
  expect(read).toContain('£28,000 short of repaying')
  expect(read).toContain('Repay £3,000, save £300 a month')
  expect(times(read, 'Loan payments')).toBe(1)
})

it('calls mortgages other only when there is one on the home', () => {
  const holdings = [holding({ mortgage: 4000 })]
  const home = { id: 'home', name: 'Mortgage', balance: 90_000, payment: 400 }
  expect(words(markup(player({ holdings, loans: [home] })))).toContain('Other mortgages')
  expect(words(markup(player({ holdings, loans })))).toMatch(/ Mortgages /)
})

it('ties every tab to its part, by ids that exist', () => {
  const tied = (page: string) => [...page.matchAll(/aria-(?:controls|labelledby)="([^"]+)"/g)].flatMap(([, ids]) => ids.split(' '))
  for (const me of [player({ partner }), player({ ring: 'outer', fame, partner, pension: { ...pension, sooner: 900 } })]) {
    const page = markup(me)
    expect(tied(page).length).toBeGreaterThan(8)
    for (const id of tied(page)) expect(page).toContain(` id="${id}"`)
  }
})

it('leads with net worth, cash, what is left and how far there is to go', () => {
  const page = words(markup(player({ cash: 3000, loans: [loans[0]] })))
  expect(page).toMatch(/Net worth \? £600 Cash £3,000 Left each payday \? £1,000 Leaving The Grind \? £1,001 a month to go/)
})

it('keeps the bank shut outside a player\'s own turn, and says when it opens', () => {
  const me = player({ loans, credit })
  const page = words(renderToStaticMarkup(<Statement state={state([me, player({ id: 'bea', name: 'Bea' })], { phase: 'roll', turnId: 'bea' })} me={me} onClose={() => {}} />))
  expect(page).toContain("It is Bea's turn. You can repay on yours.")
  expect(page).toContain("It is Bea's turn. You can borrow on yours.")
  expect(page).not.toMatch(/Repay £|Borrow £/)
})

it('does not tell a player to wait for their turn while they have it and are choosing a deal', () => {
  const page = words(markup(player({ loans, credit, pension, remortgages: [] }), { phase: 'choose', waiting: [] }))
  expect(page).toContain('Choose a deal first. Then you can repay.')
  expect(page).toContain('Choose a deal first. Then you can borrow.')
  expect(page).not.toMatch(/own turn|on yours/)
})

it('leads from borrowing to repaying, and gives the credit score beside what is owed', () => {
  const page = words(markup(player({ loans, credit })))
  expect(page).toContain('Repay what you owe, £38,400')
  expect(page).toContain('Credit score 500, Fair')
  expect(words(markup(player({ credit })))).not.toContain('Repay what you owe')
})

it('says which repayment would get a player out', () => {
  const near = (passive: number) => player({ loans: [loans[0]], cash: 5000, finances: { passive, income: 2000, expenses: 1000, cashflow: 1000 } })
  expect(words(markup(near(920)))).toMatch(/Repay, save £96 a month That gets you out of The Grind at the start of your next turn\./)
  expect(words(markup(near(900)))).not.toContain('That gets you out')
  expect(words(markup(near(1001)))).not.toContain('That gets you out') // already on the way
})

it('shows a loan that cannot be carried: what it takes, how long savings last, and that it comes first', () => {
  const dear = { id: 'dear', name: 'One Question Loans', balance: 5000, payment: 1000 }
  const now = { id: 'dear-1', turn: 3, lent: 5000, cost: 2000, paydays: 2, bought: ['Corner flat'], brought: 600 }
  const page = words(markup(player({
    cash: 1100, loans: [...loans, dear], credit, dear: { limit: 6000, room: 1000, price: 200, now, past: [] },
    finances: { passive: 0, income: 2000, expenses: 2500, cashflow: -500 },
  })))
  for (const said of [
    'You lose £500 a month. Your savings last 2 paydays.', 'Repay £1,000, save £200 a month', 'One Question Loans has to be repaid before any other loan.',
    'The bank will not lend you more today. Up to £1,000 from One Question Loans, at £200 a month for each £1,000.', 'Borrow £1,000 , £200 a month until repaid',
    '£5,000 from One Question Loans has cost you £2,000 in 2 paydays so far. Corner flat made you £600 so far: £1,400 less than the loan cost.',
  ]) expect(page).toContain(said)
  expect(page).not.toMatch(/short of repaying/)
})

it('lists the latest changes in cash, newest first', () => {
  const me = player({ cashMoves: [{ change: 900, why: 'Payday' }, { change: -4200, why: 'The boiler' }] })
  expect(words(markup(me))).toMatch(/The boiler -£4,200 Payday \+£900/)
  expect(sheetTabs(me)[1]).toBe('Cash')
})

it('has no tabs when there is only one part to show', () => {
  const page = markup(player({ ring: 'outer', cash: 90_000, outerIncome: 400_000, finances: { passive: 400_000, income: 400_000, expenses: 0, cashflow: 400_000 } }))
  expect(page).not.toContain('role="tab"')
  expect(words(page)).toMatch(/£90k of £\S+ 0 of 8 stamps/)
})

it('opens at borrowing for somebody the bank has just turned down', () => {
  const me = player({ loans, credit })
  const open = (page: string) => page.match(/aria-selected="true"[^>]*>([^<]+)</)?.[1]
  expect(open(markup(me))).toBe('Accounts')
  expect(open(renderToStaticMarkup(<OpenedPanel name="borrowing" state={state([me], { phase: 'roll' })} me={me} onClose={() => {}} />))).toBe('Borrowing')
})
