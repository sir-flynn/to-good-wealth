import { expect, it } from 'vitest'
import type { Pension } from '../../net/protocol'
import { balanceSheet } from './balanceSheet'
import { canAfford, contribution, forecast, pensionHindsight, pensionHint, rateLabel } from './pension'
import { player, state } from './testState'

const pension = (patch: Partial<Pension> = {}): Pension => ({ rate: 0, pot: 0, own: 0, employer: 0, years: 0, growth: 0, ...patch })

it('says what each choice costs, and what the employer adds', () => {
  expect(rateLabel(3050, 2)).toBe('2%: £61 from you, £183 from your employer')
  expect(rateLabel(3050, 8)).toBe('8%: £244 from you, £183 from your employer')
  expect(rateLabel(3050, 0)).toBe('Pay in nothing')
  expect(contribution(3050, 5)).toEqual({ own: 152, employer: 183 })
})

it('counts what already goes in as money that could go in', () => {
  const finances = { passive: 0, income: 2000, expenses: 1800, cashflow: 0, pension: 100 }
  expect(canAfford(player({ finances }), 5)).toBe(true)
  expect(canAfford(player({ finances }), 8)).toBe(false)
})

it('gives a range for the payout, not a promise', () => {
  expect(forecast(pension(), 2000)).toBeNull()
  expect(forecast(pension({ pot: 1000, rate: 2 }), 2000)).toMatch(/^If you left today it would pay you £50,000\. After 10 more paydays like this, usually between £[\d,]+ and £[\d,]+\.$/)
  expect(forecast(pension({ pot: 25_000, rate: 2 }), 2000)).toBe('The pot is full. It will pay you £1,250,000 when you leave The Grind.')
})

it('splits the payout and prices another start', () => {
  const paid = pension({ pot: 9000, own: 1000, employer: 3000, paid: 450_000, waited: 3, sooner: 600_000, soonerCost: 300, later: 225_000 })
  expect(pensionHindsight(paid)).toEqual([
    'Your pension paid out £450,000: a pot of £9,000, paid 50 times over.',
    'You put in £1,000. Your employer added £3,000. Growth added £5,000.',
    'You waited 3 paydays before starting. Starting at the first would have paid £150,000 more, for £300 less to spend along the way.',
    'Starting 5 paydays later would have paid £225,000 less.',
  ])
  expect(pensionHindsight({ ...paid, pot: 3500 })[1]).toContain('Bad years took away £500.')
})

it('tells someone who never joined what it would have come to', () => {
  expect(pensionHindsight(pension({ sooner: 80_000, soonerCost: 1500 }))).toEqual([
    'You never paid into a pension. Putting in 2% from the first payday would have paid you £80,000, for £1,500 less to spend along the way.',
  ])
  expect(pensionHindsight(pension())).toEqual([])
})

it('mentions the pension only early on, and only until it is settled', () => {
  expect(pensionHint(player({ pension: pension() }))).toMatch(/Money and loans/)
  for (const patch of [{ rate: 2 }, { own: 100 }, { years: 3 }]) expect(pensionHint(player({ pension: pension(patch) }))).toBeNull()
  expect(pensionHint(player())).toBeNull()
})

it('puts the pot on the balance sheet until it pays out', () => {
  const me = player({ cash: 1000, pension: pension({ pot: 4000 }) })
  expect(balanceSheet(state([me]), me).owned).toBe(5000)
  const out = player({ ring: 'outer', cash: 201_000, pension: pension({ pot: 4000, paid: 200_000 }) })
  expect(balanceSheet(state([out]), out).owned).toBe(201_000)
})
