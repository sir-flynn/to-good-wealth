import { expect, it } from 'vitest'
import type { Rates } from '../../net/protocol'
import { borrowLimit, monthlyPayment } from './loans'
import { choices, clues, dealHindsight, dealNews, decisionHeadline, loanRate, percent, rateFacts, rateNews, rateRows } from './rates'
import { player } from './testState'

const rates = (patch: Partial<Rates> = {}): Rates => ({
  base: 40, fix: 45, offer: true, decisionIn: 2, dealsIn: 12, last: null,
  forecast: { title: '', body: '', prices: 6, jobs: -4, tone: 1 }, ...patch,
})
const home = { id: 'home', name: 'Mortgage', balance: 88_000, payment: 440 }
const bank = { id: 'bank', name: 'Bank loan', balance: 3000, payment: 300 }
const car = { id: 'car', name: 'Car finance', balance: 4000, payment: 100 }
const me = player({ rate: 40, loans: [home, bank, car] })
const values = (facts: { value: string }[]) => facts.map(({ value }) => value)

it('prices a bank loan at the rate the player pays', () => {
  expect(monthlyPayment(me, 3000)).toBe(300)
  expect(monthlyPayment({ rate: 65 }, 3000)).toBe(375)
  expect(monthlyPayment({}, 3000)).toBe(300)
})

it('lends only what could still be paid at the highest rate', () => {
  const finances = { passive: 0, income: 0, expenses: 0, cashflow: 1000 }
  expect(borrowLimit(player({ rate: 40, finances }))).toBe(8000)
  expect(borrowLimit(player({ rate: 40, finances, loans: [home] }))).toBe(7000) // 146 of it goes on the mortgage
  expect(borrowLimit(player({ rate: 65, finances }))).toBe(8000)
})

it('sets the choices side by side', () => {
  expect(values(choices(rates(), me))).toEqual(['£791', '£740', '£843', '£636'])
  expect(choices(rates({ base: 60, fix: 65 }), me)).toHaveLength(3)
  expect(values(clues(rates().forecast!))).toEqual(['Up 6% in a year', 'Down 4%', 'Sounds tough'])
  expect(clues(rates().forecast!)[0]).toMatchObject({ label: 'Shop prices', explain: expect.stringContaining('not a rate anybody can borrow at') })
  expect(values(rateFacts(rates(), { ...me, fixed: true, rate: 45 }))).toEqual(['4%', 'Fixed at 4.5%', 'In 2 rounds', 'In 12 rounds'])
  expect(values(rateFacts(rates({ decisionIn: 1 }), player()))).toEqual(['4%', 'In 1 round'])
  expect(percent(45)).toBe('4.5%')
})

it('says what each choice was worth', () => {
  const result = { fixed: true, rate: 45, saved: 210, paydays: 6 }
  expect(dealHindsight(result)).toBe('You fixed at 4.5% and saved £210 over 6 paydays.')
  expect(dealHindsight({ ...result, saved: -180 })).toBe('You fixed at 4.5%. Staying variable would have saved you £180 over 6 paydays. That was the price of knowing.')
  expect(dealHindsight({ ...result, fixed: false })).toBe('You stayed variable. Fixing at 4.5% would have saved you £210 over 6 paydays.')
  expect(dealHindsight({ ...result, fixed: false, saved: -180, paydays: 1 })).toBe('You stayed variable, which saved you £180 over 1 payday compared with fixing at 4.5%.')
  expect(dealHindsight({ ...result, saved: 0 })).toMatch(/same amount/)
})

it('says when a fixed deal has ended, because the payments change with it', () => {
  const lastDeal = { fixed: true, rate: 45, saved: 210, paydays: 6 }
  expect(rateNews(rates({ base: 50 }), { ...me, lastDeal })).toBe('Your fixed deal has ended, so you now follow the bank\'s rate, 5%.')
  expect(rateNews(rates(), { ...me, lastDeal: { ...lastDeal, fixed: false } })).toBeNull()
  expect(rateNews(rates(), { ...me, lastDeal, loans: [car] })).toBeNull() // the bank's rate is nothing to them now
  expect(dealNews(rates(), { ...me, lastDeal })).toBe('You fixed at 4.5% and saved £210 over 6 paydays.')
  expect(dealNews(rates({ offer: false }), { ...me, lastDeal })).toBeNull()
  expect(dealNews(rates(), { ...me, lastDeal, ring: 'outer' })).toBeNull()
})

it('speaks up only when there is something to say', () => {
  expect(rateNews(rates(), me)).toBeNull()
  expect(rateNews(rates(), { ...me, fixed: true })).toBeNull()
  expect(rateNews(rates(), player())).toBeNull()
  expect(rateNews(rates(), { ...me, ring: 'outer' })).toBeNull()
  const last = { id: 'd', from: 40, to: 50, title: '', body: '' }
  const after = rates({ offer: false, base: 50, decisionIn: 4, last })
  expect(rateNews(after, { ...me, rate: 50 })).toBe('Your payments go up £103 a month. The bank\'s rate went up to 5%.')
  expect(rateNews({ ...after, base: 30, last: { ...last, to: 30 } }, { ...me, rate: 30 })).toBe('Your payments go down £104 a month. The bank\'s rate went down to 3%.')
  expect(rateNews({ ...after, dealsIn: 9 }, { ...me, fixed: true, rate: 45 })).toBe('Your rate stays at 4.5% for 9 more rounds. The bank\'s rate went up to 5%.')
  expect(rateNews(after, player())).toBe('Nothing changes for you: you have no mortgage or bank loan. The bank\'s rate went up to 5%.')
  expect(rateNews({ ...after, decisionIn: 3 }, me)).toBeNull()
  expect(decisionHeadline(last)).toBe('4% to 5%')
  expect(decisionHeadline({ ...last, to: 40 })).toBe('Kept at 4%')
})

it('sets the bank\'s rate beside what each loan costs, and a fixed deal beside both', () => {
  const rows = (rate: Rates, who = me) => rateRows(rate, who).map(({ name, base, adds, pays, yours }) => `${name}: ${percent(base)} + ${percent(adds)} = ${pays}${yours ? ', yours' : ''}`)
  const variable = ['Mortgage: 4% + 2% = 6% a year, yours', 'Bank loan: 4% + 6% = 10% a month, yours']
  expect(rows(rates({ offer: false }))).toEqual(variable)
  expect(rows(rates())).toEqual([...variable, 'Mortgage, fixed: 4.5% + 2% = 6.5% a year', 'Bank loan, fixed: 4.5% + 6% = 10.5% a month'])
  expect(rows(rates({ base: 50, offer: false }), { ...me, fixed: true, rate: 45 })).toEqual([
    'Mortgage, fixed: 4.5% + 2% = 6.5% a year, yours', 'Bank loan, fixed: 4.5% + 6% = 10.5% a month, yours', 'Mortgage, variable: 5% + 2% = 7% a year', 'Bank loan, variable: 5% + 6% = 11% a month',
  ])
  const credit = { score: 760, saved: 0, proven: true, cooling: 0, marks: [] }
  expect(rows(rates(), player({ credit }))).toEqual(['Bank loan: 4% + 2% = 6% a month, yours'])
})

it('puts a rate on each loan that comes to what it costs', () => {
  const cost = (loan: typeof home, who = me) => loanRate(loan, who)
  expect([home, bank, car].map((loan) => cost(loan))).toEqual(['6% a year', '10% a month', '2.5% a month'])
  expect(cost(home, { ...me, fixed: true, rate: 45 })).toBe('6.5% a year, fixed')
  expect(cost({ id: 'student', name: '', balance: 9000, payment: 45 })).toBe('6% a year')
  expect(cost({ id: 'dear', name: '', balance: 2000, payment: 400 })).toBe('20% a month')
  expect(cost({ id: 'tax', name: '', balance: 6000, payment: 1100 })).toBe('the bank\'s rate plus 4% a year')
})
