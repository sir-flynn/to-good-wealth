import { expect, test } from 'vitest'
import { bankOpen, borrowLimit, repayLimit, shortfall } from './loans'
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

test('repays the bank in thousands and other loans only in full', () => {
  const bank = { id: 'bank', name: 'Bank loan', balance: 5000, payment: 500 }
  expect(repayLimit(bank, 3900)).toBe(3000)
  expect(repayLimit(bank, 50_000)).toBe(5000)
  expect(repayLimit({ ...bank, id: 'car' }, 4999)).toBe(0)
  expect(repayLimit({ ...bank, id: 'car' }, 5000)).toBe(5000)
})

test('offers the smallest loan that closes the gap, if the bank would lend it', () => {
  const me = player({ cash: 3000 })
  expect(shortfall(3000, me, state([me]))).toBeNull()
  expect(shortfall(4400, me, state([me]))).toEqual({ short: 1400, borrow: 2000, canBorrow: true })
  expect(shortfall(13_001, me, state([me]))).toEqual({ short: 10_001, borrow: 11_000, canBorrow: false })
})
