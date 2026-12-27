import { expect, test } from 'vitest'
import type { Credit } from '../../net/protocol'
import { loanHint } from './loanHint'
import { player, state } from './testState'

const credit: Credit = { score: 500, saved: 0, proven: false, cooling: 0, marks: [] }
const hint = (patch: Parameters<typeof player>[0] = {}, turnNo = 5) => {
  const me = player({ credit, ...patch })
  return loanHint(me, state([me], { phase: 'roll', turnNo }))
}

test('introduces loans, at what the bank would really charge', () => {
  expect(hint()).toBe('The bank lends up to £8,000, at £100 a month per £1,000. It helps if what you buy pays more. See Money and loans.')
})

test('keeps quiet when it would be no use', () => {
  expect(hint({}, 1)).toBeNull() // the first time round the table
  expect(hint({ cash: 20_000 })).toBeNull()
  expect(hint({ ring: 'outer' })).toBeNull()
  expect(hint({ finances: { passive: 0, income: 0, expenses: 0, cashflow: 10 } })).toBeNull()
})

test('has nothing to tell somebody who has borrowed before', () => {
  expect(hint({ loans: [{ id: 'bank', name: 'Bank loan', balance: 1000, payment: 100 }] })).toBeNull()
  expect(hint({ credit: { ...credit, proven: true } })).toBeNull()
  expect(hint({ credit: { ...credit, cooling: 2 } })).toBeNull()
})
