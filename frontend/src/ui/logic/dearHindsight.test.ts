import { expect, it } from 'vitest'
import type { DearLoan } from '../../net/protocol'
import { dearHindsight, dearLoans, justOver } from './dearHindsight'
import { player, state } from './testState'

const loan = (patch: Partial<DearLoan> = {}): DearLoan => ({ id: 'dear-1', turn: 8, lent: 4000, cost: 2400, paydays: 3, bought: ['Corner flat'], brought: 3000, ended: 'repaid', ...patch })

it('sets what the loan cost beside what it bought', () => {
  expect(dearHindsight(loan())).toBe('You borrowed £4,000 from One Question Loans. It cost you £2,400 over 3 paydays. You repaid it. Corner flat made you £3,000 so far. That is £600 more than the loan cost.')
  expect(dearHindsight(loan({ sold: true, brought: 1900 }))).toMatch(/Corner flat made you £1,900\. That is £500 less than the loan cost\.$/)
  expect(dearHindsight(loan({ sold: true, brought: -700 }))).toMatch(/Corner flat lost you £700\.$/)
  expect(dearHindsight(loan({ brought: 2400 }))).toContain('exactly what the loan cost')
})

it('says how it ended, or that it has not', () => {
  expect(dearHindsight(loan({ ended: undefined, bought: [] }))).toBe('You borrowed £4,000 from One Question Loans. It has cost you £2,400 over 3 paydays so far.')
  expect(dearHindsight(loan({ ended: undefined, cost: 0, paydays: 0, bought: [] }))).toMatch(/It has cost you nothing yet\.$/)
  expect(dearHindsight(loan({ cost: 0, paydays: 0, bought: [] }))).toMatch(/It cost nothing, as no payday came in between\. You repaid it\.$/)
  expect(dearHindsight(loan({ ended: 'freshStart', brought: 1100 }))).toMatch(/savings ran out\. Corner flat made you £1,100, then went with everything else\.$/)
  expect(dearHindsight(loan({ ended: 'left', bought: ['Corner flat', 'Kiosk'], brought: 9000 }))).toMatch(/cleared it\. Corner flat and Kiosk made you £9,000\. That is £6,600 more than the loan cost\.$/)
})

it('lists the loan still owed first, and tells of an ending for one round', () => {
  const now = loan({ id: 'dear-9', ended: undefined })
  const me = player({ dear: { limit: 6000, room: 2000, price: 200, now, past: [loan(), loan({ id: 'dear-2', turn: 12 })] } })
  expect(dearLoans(me).map(({ id }) => id)).toEqual(['dear-9', 'dear-2', 'dear-1'])
  expect(justOver(state([me], { turnNo: 13 }), me, 'repaid')?.id).toBe('dear-2')
  expect(justOver(state([me], { turnNo: 14 }), me, 'repaid')).toBeUndefined()
  expect(justOver(state([me], { turnNo: 13 }), me, 'left')).toBeUndefined()
})
