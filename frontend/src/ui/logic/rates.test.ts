import { expect, it } from 'vitest'
import type { Rates } from '../../net/protocol'
import { borrowLimit, monthlyPayment } from './loans'
import { choices, clues, dealHindsight, decisionHeadline, percent, rateFacts, rateNews } from './rates'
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
  expect(values(clues(rates().forecast!))).toEqual(['Up 6% in a year', 'Down 4%', 'Tough'])
  expect(values(rateFacts(rates(), { ...me, fixed: true, rate: 45 }))).toEqual(['4%', 'Fixed at 4.5%', 'In 2 rounds'])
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

it('speaks up only when there is something to say', () => {
  expect(rateNews(rates(), me)).toEqual(['Fixed rates are on offer at 4.5%, but only until the bank\'s next decision.'])
  expect(rateNews(rates(), { ...me, fixed: true })).toEqual([])
  expect(rateNews(rates(), player())).toEqual([])
  expect(rateNews(rates(), { ...me, ring: 'outer' })).toEqual([])
  const last = { id: 'd', from: 40, to: 50, title: '', body: '' }
  const after = rates({ offer: false, base: 50, decisionIn: 4, last })
  expect(rateNews(after, { ...me, rate: 50 })).toEqual(['The bank raised its rate to 5%. You pay £103 a month more.'])
  expect(rateNews(after, { ...me, fixed: true, rate: 45 })).toEqual(['The bank raised its rate to 5%. Yours is fixed, so you pay the same.'])
  expect(rateNews({ ...after, decisionIn: 3 }, me)).toEqual([])
  expect(decisionHeadline(last)).toBe('Raised from 4% to 5%')
  expect(decisionHeadline({ ...last, to: 40 })).toBe('Kept at 4%')
})
