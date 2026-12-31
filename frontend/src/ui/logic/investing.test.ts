import { expect, it } from 'vitest'
import type { Closing, Ending } from '../../net/protocol'
import { announcement } from './announcement'
import { endingNews, figures, hindsight, isFullStake, marketOpen, marketShut, mostShares, otherShares, priceMove, reportsKey, stakeLine, tradeNews } from './investing'
import { holding, player, state } from './testState'

const ending = (patch: Partial<Ending>): Ending => ({
  id: 'e', name: 'Kettle Cloud', kind: 'boom', title: '', body: '', price: 50, turn: 4, stakes: [], ...patch,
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

it('goes by what shares from The Grind really cost, and what those sold there would have become', () => {
  const both = { ...stake, kept: 1000, paid: 1000, sold: 50, takings: 1000, extra: 950 }
  expect(hindsight(ending({ kind: 'bust', price: 0, stakes: [both] }), 'me')).toEqual([
    'You held on and lost the £1,000 you put in.',
    'You sold 50 shares in time for £1,000. Waiting would have cost you £1,000.',
  ])
  expect(hindsight(ending({ stakes: [both] }), 'me')).toEqual([
    'You held on and received £50,000, £49,000 more than you paid.',
    'You sold 50 shares early for £1,000. Waiting would have paid £49,000 more, because shares from The Grind became more of them in The Good Life.',
  ])
  expect(stakeLine(holding({ kind: 'shares', price: 25, qty: 1000, paid: 1000 }), 30)).toBe('You hold 1,000 shares, which cost you £1,000 in all. They are worth £30,000, £29,000 more than you paid.')
})

it('puts figures and stakes into words', () => {
  const report = { title: '', body: '', price: 20, sales: -8, runway: 1, bosses: -1 as const }
  expect(figures(report).map(({ value }) => value)).toEqual(['Down 8%', '1 month', 'Selling their shares'])
  expect(stakeLine(holding({ kind: 'shares', price: 20, qty: 10 }), 26)).toBe('You hold 10 shares, bought at £20 each. They are worth £260, £60 more than you paid.')
})

it('says how the latest report moved the price', () => {
  const company = (...prices: number[]) => ({
    id: 'c', name: '', about: '', price: prices.at(-1)!, reports: prices.map((price) => ({ title: '', body: '', price, sales: 0, runway: 9, bosses: 0 as const })),
  })
  expect(priceMove(company(19))).toBe('')
  expect(priceMove(company(15, 19, 12))).toBe(', down from £19')
  expect(priceMove(company(12, 19))).toBe(', up from £12')
})

it('confirms a trade once the shares have changed hands, and not before', () => {
  const bought = { verb: 'Buy' as const, qty: 230, price: 37, held: 20 }
  expect(tradeNews(bought, 'Tidal Toast', 20)).toBeNull()
  expect(tradeNews(bought, 'Tidal Toast', 250)).toBe('You bought 230 shares in Tidal Toast at £37, for £8,510.')
  expect(tradeNews({ verb: 'Sell', qty: 1, price: 37, held: 1 }, 'Tidal Toast', 0)).toBe('You sold 1 share in Tidal Toast at £37, for £37.')
  expect(tradeNews({ verb: 'Sell', qty: 10_000, price: 30, held: 10_000, tax: 47_280 }, 'Tidal Toast', 0)).toBe('You sold 10,000 shares in Tidal Toast at £30, for £252,720 after £47,280 tax.')
})

it('tells a holder until they next roll when a company has gone, whether it was lost or bought', () => {
  const bea = player({ id: 'bea' })
  const kept = { ...stake, kept: 100, paid: 2000 }
  const bust = ending({ kind: 'bust', price: 0, stakes: [kept] })
  const told = (turnNo: number, rolled: number, endings = [bust]) => {
    const me = player({ rolled })
    return endingNews(state([bea, me], { turnNo, endings }), me)
  }
  expect(told(5, 2)).toEqual(['Kettle Cloud went bust. You held on and lost the £2,000 you put in.'])
  expect(told(6, 4)).toHaveLength(1) // had the last turn before it
  expect(told(10, 4)).toHaveLength(1) // then missed two, at turns 6 and 8
  expect(told(7, 6)).toEqual([])
  expect(told(5, 2, [ending({ stakes: [kept] })])).toEqual(['Kettle Cloud was bought for £50 a share. You held on and received £5,000, £3,000 more than you paid.'])
  expect(told(5, 2, [ending({ stakes: [{ ...stake, sold: 9, takings: 90 }] })])).toEqual([]) // sold up long ago
  expect(endingNews(state([bea], { turnNo: 5, endings: [bust] }), bea)).toEqual([])
})

it('reads the news out on the holder\'s own turn, even as they escape', () => {
  const endings = [ending({ kind: 'bust', price: 0, stakes: [{ ...stake, kept: 100, paid: 2000 }] })]
  const heard = (escapedTurn: number) => announcement(state([player({ rolled: 2, escapedTurn }), player({ id: 'bea' })], { phase: 'roll', turnNo: 9, endings }), 'me')
  expect(heard(0)).toBe('Your turn. Kettle Cloud went bust. You held on and lost the £2,000 you put in. Roll to move.')
  expect(heard(9)).toBe('You have escaped The Grind. Kettle Cloud went bust. You held on and lost the £2,000 you put in. Roll to move.')
})

it('finds the shares that came from cards', () => {
  const me = player({ holdings: [holding(), holding({ id: 'a', kind: 'shares', class: 'tidal-toast' }), holding({ id: 'b', kind: 'shares', class: 'CRMP' })] })
  const companies = [{ id: 'tidal-toast', name: '', about: '', price: 1, reports: [] }]
  expect(otherShares(state([me], { companies }), me).map(({ id }) => id)).toEqual(['b'])
})

it('says why the market is shut', () => {
  const me = player()
  const table = [me, player({ id: 'bea', name: 'Bea' })]
  expect(marketShut(state(table, { phase: 'roll' }), me)).toBeNull()
  expect(marketShut(state(table), me)).toBe('You have rolled, so the market is shut until your turn is over.')
  expect(marketShut(state(table, { turnId: 'bea', waiting: ['bea', 'me'] }), me)).toBe('The card on the table needs your answer first. Then the market is open to you.')
  const last = { left: 1, total: 2, why: 'flag', firstId: 'bea' } satisfies Closing
  expect(marketShut(state(table, { phase: 'roll', turnId: 'bea', closing: last }), me)).toBe('You have had your last turn, so the market has shut for you.')
  expect(marketShut(state([...table].reverse(), { phase: 'roll', turnId: 'bea', closing: last }), me)).toBeNull()
  const called = { left: 2, total: 2, why: 'flag', firstId: 'me', aloneId: 'bea' } satisfies Closing // from the first seat, with the rest of the round to come
  expect(marketShut(state(table, { phase: 'roll', turnId: 'bea', closing: called }), me)).toContain('You have had your last turn')
  expect(marketShut(state(table, { phase: 'roll', turnId: 'bea', closing: { ...called, firstId: 'bea', aloneId: 'me' } }), me)).toBeNull()
  expect(marketShut(state([me], { phase: 'roll', turnId: 'gone', closing: called }), me)).toBeNull() // the other one has left, so nobody is alone
  expect(marketShut(state(table, { phase: 'roll', pause: { byId: 'bea', agreed: ['bea', 'me'], on: true, until: 0 } }), me)).toContain('paused')
  expect(marketShut(state(table, { phase: 'roll', pause: { byId: 'bea', agreed: ['bea'], on: false, until: 0 } }), me)).toBeNull()
})

it('knows a new report from one that has been read', () => {
  const report = { title: '', body: '', price: 1, sales: 0, runway: 9, bosses: 0 as const }
  const company = { id: 'c', name: '', about: '', price: 1, reports: [report] }
  const key = reportsKey({ code: 'A', companies: [company] })
  expect(reportsKey({ code: 'A', companies: [{ ...company, price: 9 }] })).toBe(key)
  expect(reportsKey({ code: 'A', companies: [{ ...company, reports: [report, report] }] })).not.toBe(key)
  expect(reportsKey({ code: 'A', companies: [{ ...company, id: 'd' }] })).not.toBe(key)
})

it('opens the market before your own roll and all through the turns of others, in either ring', () => {
  const me = player()
  expect(marketOpen(state([me], { phase: 'roll' }), me)).toBe(true)
  expect(marketOpen(state([me], { phase: 'card' }), me)).toBe(false)
  expect(marketOpen(state([me], { phase: 'roll', turnId: 'bea' }), me)).toBe(true)
  expect(marketOpen(state([me], { turnId: 'bea', waiting: ['bea'] }), me)).toBe(true)
  const out = player({ ring: 'outer' })
  expect(marketOpen(state([out], { phase: 'roll' }), out)).toBe(true)
  expect(marketShut(state([out], { phase: 'roll' }), out)).toBeNull()
})

it('stops a stake in The Good Life at one payday\'s worth', () => {
  const toast = { id: 'toast', name: 'Tidal Toast', about: '', price: 20, reports: [] }
  const holdings = [holding({ kind: 'shares', class: 'toast', qty: 4000 })]
  const out = player({ ring: 'outer', cash: 1_000_000, outerIncome: 100_000, holdings })
  expect(mostShares(out, toast)).toBe(1000)
  expect(mostShares({ ...out, cash: 100 }, toast)).toBe(5)
  expect(mostShares({ ...out, ring: 'inner' }, toast)).toBe(50_000)
  expect(isFullStake(out, toast)).toBe(false)
  expect(isFullStake({ ...out, outerIncome: 60_000 }, toast)).toBe(true)
  expect(mostShares({ ...out, outerIncome: 60_000 }, toast)).toBe(0)
})
