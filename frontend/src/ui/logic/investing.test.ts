import { expect, it } from 'vitest'
import type { Ending } from '../../net/protocol'
import { figures, hindsight, marketOpen, stakeLine } from './investing'
import { holding, player, state } from './testState'

const ending = (patch: Partial<Ending>): Ending => ({
  id: 'e', name: 'Kettle Cloud', kind: 'boom', title: '', body: '', price: 50, stakes: [], ...patch,
})
const stake = { playerId: 'me', kept: 0, paid: 0, sold: 0, takings: 0 }

it('tells a seller what they missed or dodged', () => {
  const sold = { ...stake, sold: 100, takings: 3000 }
  expect(hindsight(ending({ stakes: [sold] }), 'me')).toEqual(['You sold 100 shares early for £3,000. Waiting would have paid £2,000 more.'])
  expect(hindsight(ending({ kind: 'bust', price: 0, stakes: [sold] }), 'me')).toEqual(['You sold 100 shares in time for £3,000. Waiting would have cost you £3,000.'])
})

it('tells a holder what it was worth', () => {
  const kept = { ...stake, kept: 100, paid: 2000 }
  expect(hindsight(ending({ stakes: [kept] }), 'me')).toEqual(['You held on and received £5,000, £3,000 more than you paid.'])
  expect(hindsight(ending({ kind: 'bust', price: 0, stakes: [kept] }), 'me')).toEqual(['You held on and lost the £2,000 you put in.'])
  expect(hindsight(ending({ stakes: [kept] }), 'bea')).toEqual(['You had no shares in this one.'])
})

it('puts figures and stakes into words', () => {
  const report = { title: '', body: '', price: 20, sales: -8, runway: 1, bosses: -1 as const }
  expect(figures(report).map(({ value }) => value)).toEqual(['Down 8%', '1 month', 'Selling their shares'])
  expect(stakeLine(holding({ kind: 'shares', price: 20, qty: 10 }), 26)).toBe('You hold 10 shares worth £260, £60 more than you paid.')
})

it('opens the market only before your own roll, in The Grind', () => {
  const me = player()
  expect(marketOpen(state([me], { phase: 'roll' }), me)).toBe(true)
  expect(marketOpen(state([me], { phase: 'card' }), me)).toBe(false)
  expect(marketOpen(state([me], { phase: 'roll', turnId: 'bea' }), me)).toBe(false)
  const out = player({ ring: 'outer' })
  expect(marketOpen(state([out], { phase: 'roll' }), out)).toBe(false)
})
