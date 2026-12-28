import { expect, it } from 'vitest'
import type { DearLoan } from '../../net/protocol'
import { dearHindsight, dearLoans, dearNews, justOver } from './dearHindsight'
import { player, state } from './testState'

const loan = (patch: Partial<DearLoan> = {}): DearLoan => ({ id: 'dear-1', turn: 8, lent: 4000, cost: 2400, paydays: 3, bought: ['Corner flat'], brought: 3000, ended: 'repaid', ...patch })

it('sets what the loan cost beside what it bought', () => {
  expect(dearHindsight(loan())).toBe('£4,000 from One Question Loans cost you £2,400 in 3 paydays. Corner flat made you £3,000 so far. That is £600 more than the loan cost.')
  expect(dearHindsight(loan({ sold: true, brought: 1900 }))).toMatch(/Corner flat made you £1,900\. That is £500 less than the loan cost\.$/)
  expect(dearHindsight(loan({ sold: true, brought: -700 }))).toMatch(/Corner flat lost you £700\.$/)
  expect(dearHindsight(loan({ brought: 2400 }))).toContain('exactly what the loan cost')
})

it('counts what the bank charged for its part', () => {
  expect(dearHindsight(loan({ bank: 5000, bankCost: 1500, sold: true, brought: 22_000 }))).toBe(
    '£4,000 from One Question Loans cost you £2,400 in 3 paydays, and £5,000 from the bank £1,500. Corner flat made you £22,000. That is £18,100 more than the loans cost.')
  expect(dearHindsight(loan({ bank: 5000, bankCost: 0 }))).not.toContain('bank')
})

it('says how it ended, or that it has not', () => {
  expect(dearHindsight(loan({ ended: undefined, bought: [] }))).toBe('£4,000 from One Question Loans has cost you £2,400 in 3 paydays so far.')
  expect(dearHindsight(loan({ ended: undefined, cost: 0, paydays: 0, bought: [] }))).toMatch(/has cost you nothing yet\.$/)
  expect(dearHindsight(loan({ cost: 0, paydays: 0, bought: [] }))).toMatch(/cost you nothing, as no payday came in between\.$/)
  expect(dearHindsight(loan({ ended: 'left', bought: ['Corner flat', 'Kiosk'], brought: 9000 }))).toMatch(/cleared it\. Corner flat and Kiosk made you £9,000\. That is £6,600 more than the loan cost\.$/)
})

it('says what a fresh start took, whether or not the loan had been repaid', () => {
  const sunk = { sold: true, lost: 11_500, brought: -11_500 }
  expect(dearHindsight(loan({ ...sunk, ended: 'freshStart', cost: 1600, paydays: 2, bank: 5000, bankCost: 1000 }))).toBe(
    '£4,000 from One Question Loans cost you £1,600 in 2 paydays, and £5,000 from the bank £1,000. Corner flat went in a fresh start, with the £11,500 you had put in.')
  expect(dearHindsight(loan({ ...sunk, brought: 1800 - 11_500 }))).toMatch(/Corner flat made you £1,800, then went in a fresh start, with the £11,500 you had put in\.$/)
  expect(dearHindsight(loan({ ...sunk, brought: -300 - 11_500 }))).toMatch(/Corner flat lost you £300, then went in a fresh start/)
})

it('lists the loan still owed first, and tells of an ending for one round', () => {
  const now = loan({ id: 'dear-9', ended: undefined })
  const me = player({ dear: { limit: 6000, room: 2000, price: 200, now, past: [loan(), loan({ id: 'dear-2', turn: 12 })] } })
  expect(dearLoans(me).map(({ id }) => id)).toEqual(['dear-9', 'dear-2', 'dear-1'])
  expect(justOver(state([me], { turnNo: 13 }), me, 'repaid')?.id).toBe('dear-2')
  expect(dearNews(state([me], { turnNo: 13 }), me)).toMatch(/cost you £2,400/)
  expect(dearNews(state([me], { turnNo: 14 }), me)).toBeNull()
  expect(justOver(state([me], { turnNo: 13 }), me, 'left')).toBeUndefined()
})
