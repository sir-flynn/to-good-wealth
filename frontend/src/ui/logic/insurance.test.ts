import { expect, it } from 'vitest'
import type { PastCover, Policy, Quote } from '../../net/protocol'
import { coverHindsight, coverWorth, justEnded, policyLine, quoteFacts } from './insurance'
import { player, state } from './testState'

const quote: Quote = {
  plan: 'p', name: 'Payslip Protector', about: '', print: '', for: 'losing your job', premium: 90, months: 6, excess: 200, limit: 1800, loss: 2000, typical: 1800, claims: 57, customers: 100,
}
const past = (patch: Partial<PastCover>): PastCover => ({ id: 'x', name: 'Payslip Protector', for: 'losing your job', taken: true, paid: 540, claimed: 0, turn: 5, ...patch })

it('shows the whole cost of a quote, and leaves out an excess of nothing', () => {
  expect(quoteFacts(quote).map(({ value }) => value)).toEqual(['£90 a month', '£540', '£1,800', '£200', '57 per 100, £1,800 each'])
  expect(quoteFacts({ ...quote, excess: 0 })).toHaveLength(4)
})

it('sets what the worst would cost without cover beside what it would cost with it', () => {
  expect(coverWorth(quote, player({ cash: 2000 }))).toBe('Without cover, losing your job could cost you £2,000. You could pay that yourself. With it, you would pay £200.')
  expect(coverWorth(quote, player({ cash: 900 }))).toContain('borrow £2,000, at £200 a month')
  expect(coverWorth({ ...quote, excess: 0, limit: 1000 }, player())).toContain('With it, you would pay £1,000.')
  expect(coverWorth({ ...quote, excess: 0, limit: 2000 }, player())).toContain('With it, you would pay nothing.')
})

it('tells a buyer what cover came to, without scolding', () => {
  expect(coverHindsight(past({}))).toBe('You paid £540 for Payslip Protector and never claimed. That is not a mistake by itself: you paid not to worry.')
  expect(coverHindsight(past({ claimed: 1800 }))).toContain('£1,260 ahead')
  expect(coverHindsight(past({ claimed: 300 }))).toContain('Being covered cost you £240')
})

it('tells a player who said no what it was for, and what they saved or missed', () => {
  expect(coverHindsight(past({ taken: false }))).toMatch(/^You turned down Payslip Protector, cover for losing your job, and never needed it\./)
  expect(coverHindsight(past({ taken: false }))).toContain('You kept the £540')
  expect(coverHindsight(past({ taken: false, claimed: 1800 }))).toContain('Going without cost you £1,260')
  expect(coverHindsight(past({ taken: false, claimed: 300 }))).toContain('saved you £240')
})

it('describes a policy before it starts and once it is paid up', () => {
  const policy: Policy = { id: 'y', plan: 'p', name: '', print: '', premium: 90, excess: 0, limit: 1000, live: false, months: 6, left: 6, paid: 0, claimed: 0 }
  expect(policyLine(policy)).toBe('Cover starts at your next payday, £90 a month. Pays up to £1,000 a claim.')
  expect(policyLine({ ...policy, live: true, months: 1, left: 0, excess: 50 })).toBe('1 month of cover left, nothing more to pay. Pays up to £1,000 a claim, after the first £50.')
})

it('brings up cover that ended on the last roll only', () => {
  const me = player({ insurance: { quote: null, policies: [], past: [past({})] } })
  expect(justEnded(state([me], { turnNo: 6 }), me)).toHaveLength(1)
  expect(justEnded(state([me], { turnNo: 7 }), me)).toHaveLength(0)
  expect(justEnded(state([player()]), player())).toEqual([])
})
