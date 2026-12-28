import { expect, test } from 'vitest'
import { aboutDear, borrowing, ceiling, lenders, mostToBorrow, shareLoan, shortfall } from './borrowing'
import { player, state } from './testState'

// The bank lends this player up to £8,000 with rates at their highest, or £4,000 on half the money, and the other lender £6,000.
const me = player({ rate: 40 })
const stretched = player({ rate: 40, finances: { passive: 0, income: 2000, expenses: 1500, cashflow: 500 } })
const dearLoan = { id: 'dear', name: 'One Question Loans', balance: 6000, payment: 1200 }

test('the bank lends first, and the dearer lender only what is left', () => {
  expect(shareLoan(me, 8000)).toEqual({ bank: 8000, dear: 0, bankCost: 800, dearCost: 0, monthly: 800 })
  expect(shareLoan(stretched, 7000)).toEqual({ bank: 4000, dear: 3000, bankCost: 400, dearCost: 600, monthly: 1000 })
  expect(mostToBorrow(stretched)).toBe(10_000)
})

test('the move says what would be owed to the dearer lender, and only then', () => {
  expect(borrowing(me, 3000)).toEqual({ type: 'borrow', amount: 3000 })
  expect(borrowing(stretched, 7000)).toEqual({ type: 'borrow', amount: 7000, owed: 3000 })
  const again = { ...stretched, loans: [{ ...dearLoan, balance: 2000 }], dear: { limit: 6000, room: 4000, price: 200, past: [] } }
  expect(borrowing(again, 7000)).toMatchObject({ owed: 5000 })
})

test('says who lends what, once the bank will not lend it all', () => {
  expect(lenders(me, 8000)).toBeNull()
  expect(lenders(stretched, 7000)).toBe('£3,000 of it from One Question Loans.')
  expect(lenders(player({ finances: { ...me.finances, cashflow: 0 } }), 2000)).toBe('The bank will not lend this on your income, so it comes from One Question Loans.')
  expect(aboutDear(stretched, 7000)).toMatch(/^The bank lends you £4,000 for £400 a month\. One Question Loans charges £600 a month for £3,000\. Paying that never makes the loan smaller/)
  expect(aboutDear(player({ finances: { ...me.finances, cashflow: 0 } }), 2000)).toMatch(/^One Question Loans charges £400 a month for £2,000\./)
})

test('finds the smallest loan that closes a gap, up to what anybody would lend', () => {
  const at = (price: number, who = stretched) => shortfall(price, who, state([who]))
  expect(at(3000)).toBeNull()
  expect(at(4400)).toEqual({ short: 1400, borrow: 2000, inReach: true })
  expect(at(13_000)).toMatchObject({ borrow: 10_000, inReach: true })
  expect(at(13_001)).toMatchObject({ borrow: 11_000, inReach: false })
  expect(shortfall(4400, me, state([me], { turnId: 'bea' }))?.inReach).toBe(false)
})

test('explains the ceiling', () => {
  expect(ceiling(stretched)).toContain("three months' salary, £6,000")
  expect(ceiling({ ...me, dear: undefined })).toBe('The bank stops at what your income can carry.') // from an older server
  const full = player({ loans: [dearLoan], finances: { ...me.finances, cashflow: -500 }, dear: { limit: 6000, room: 0, price: 200, past: [] } })
  expect(ceiling(full)).toMatch(/^Nobody will lend you more today\. You owe One Question Loans £6,000/)
})
