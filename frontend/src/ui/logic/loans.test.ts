import { expect, test } from 'vitest'
import { bankOpen, lendersOpen, lendersShut, borrowLimit, repayLimit } from './loans'
import { player, state } from './testState'

const withCashflow = (cashflow: number) => player({ finances: { passive: 0, income: 0, expenses: 0, cashflow } })

test('lends whole thousands while cashflow stays at or above zero', () => {
  expect(borrowLimit(withCashflow(1000))).toBe(10_000)
  expect(borrowLimit(withCashflow(199))).toBe(1000)
  expect(borrowLimit(withCashflow(99))).toBe(0)
  expect(borrowLimit(withCashflow(-50))).toBe(0)
  expect(borrowLimit(withCashflow(500_000))).toBe(1_000_000)
  expect(borrowLimit(player({ ring: 'outer' }))).toBe(0)
})

test('the bank is open only on your own turn, until you have answered the card', () => {
  const me = player()
  expect(bankOpen(state([me], { phase: 'roll', waiting: [] }), me)).toBe(true)
  expect(bankOpen(state([me]), me)).toBe(true)
  expect(bankOpen(state([me], { waiting: ['other'] }), me)).toBe(false)
  expect(bankOpen(state([me], { phase: 'choose', waiting: [] }), me)).toBe(false)
  expect(bankOpen(state([me], { turnId: 'other' }), me)).toBe(false)
})

test('repays what was borrowed in play in thousands, and other loans only in full', () => {
  const bank = { id: 'bank', name: 'Bank loan', balance: 5000, payment: 500 }
  const holding = (cash: number) => player({ cash })
  expect(repayLimit(bank, holding(3900))).toBe(3000)
  expect(repayLimit(bank, holding(50_000))).toBe(5000)
  expect(repayLimit({ ...bank, id: 'dear' }, holding(3900))).toBe(3000)
  expect(repayLimit({ ...bank, id: 'car' }, holding(4999))).toBe(0)
  expect(repayLimit({ ...bank, id: 'car' }, holding(5000))).toBe(5000)
})

test('the dearer lender is repaid before anybody else', () => {
  const bank = { id: 'bank', name: 'Bank loan', balance: 5000, payment: 500 }
  const dear = { id: 'dear', name: 'One Question Loans', balance: 2000, payment: 400 }
  const me = player({ cash: 9000, loans: [bank, dear] })
  expect(repayLimit(bank, me)).toBe(0)
  expect(repayLimit(dear, me)).toBe(2000)
})

test('lends nothing once the last lap has been called, and still takes repayments', () => {
  const me = player()
  const now = state([me], { phase: 'roll', waiting: [], closing: { left: 2 } })
  expect(lendersOpen(state([me]), me)).toBe(true)
  expect(lendersOpen(now, me)).toBe(false)
  expect(bankOpen(now, me)).toBe(true)
  expect(lendersShut(now, me)).toContain('Nobody lends anything now')
  expect(lendersShut(state([me]), me)).toBeNull()
})
