import { describe, expect, it } from 'vitest'
import type { Way } from '../../net/protocol'
import { arrivalLines } from './arrival'
import { quickSale } from './gains'
import { aboutOwned, askedNews, conditionOf, manageName, manageShut, ownedOutHere, saleFacts, saleShut, wayFacts, wayName } from './owning'
import { holding, player, state } from './testState'

const me = player({ ring: 'outer', cash: 40_000 })
const flat = holding({ name: 'Flat above a chippy', cashflow: 26_000, worth: 130_000, mortgage: 0, quick: 91_000 })
const cafe = holding({ id: 'c', kind: 'business', name: 'Garden centre cafe', cashflow: 235_000, mortgage: 0, stage: 1 })
const proper: Way = { cost: 31_200, adds: 7800, risk: 20 }
const cheap: Way = { cost: 18_200, adds: 7800, risk: 50, harms: { playerId: 'bea', holdingId: 'x', what: "Bea's hotel next door loses bookings." } }
const now = state([me, player({ id: 'bea', name: 'Bea' })], { phase: 'roll' })

it('lists like with like', () => {
  const shares = holding({ id: 's', kind: 'shares' })
  const hotel = holding({ id: 'h2', kind: 'hotel', space: 2 })
  expect(ownedOutHere(player({ holdings: [shares, hotel, cafe, flat] })).map(({ id }) => id)).toEqual(['h', 'c', 'h2', 's'])
})

it('says what a thing is and what it pays by the payday', () => {
  expect(aboutOwned({}, { ...flat, level: 2, mortgage: 9000 })).toBe('Extended, pays £26,000 each payday, £9,000 mortgage')
  expect(aboutOwned({}, cafe)).toBe('Growing, pays £235,000 each payday')
  expect(aboutOwned({}, { ...cafe, level: 1 })).toBe('Growing, grown once, pays £235,000 each payday')
  expect(aboutOwned({ tickers: [{ class: 'T', name: '', price: 25 }] }, holding({ kind: 'shares', class: 'T', price: 9, qty: 2000, mortgage: 0, cashflow: 0 }))).toBe('2,000 shares at £25, pays nothing')
})

it('tells an owner what is going on with it', () => {
  const works = { level: 2, started: 3, left: 2 }
  expect(conditionOf({ ...flat, works })).toEqual(['Being extended. It should be finished in 2 paydays.'])
  expect(conditionOf({ ...flat, works: { ...works, level: 1, left: 1 } })).toEqual(['Being done up. It should be finished on your next payday.'])
  expect(conditionOf({ ...flat, works: { ...works, stopped: true, cost: 15_600 }, runDown: true, snag: 'The lease has a year left.' })).toEqual([
    'The work has stopped half finished, and needs £15,600 more.', 'Run down, so it pays less until it is put right or done up.', 'The lease has a year left.',
  ])
  expect(conditionOf({ ...flat, level: 2, works })).toEqual(['Being put right. It should be finished in 2 paydays.'])
  expect(conditionOf(flat)).toEqual([])
})

describe('the way to do something about it', () => {
  it('is named by what the server offers, and is not there without', () => {
    const ways = [proper, cheap]
    expect(manageName({ ...flat, ways })).toBe('Do it up or sell')
    expect(manageName({ ...flat, ways, level: 1, quick: 0 })).toBe('Extend it')
    expect(manageName({ ...flat, ways: [proper], level: 2, runDown: true })).toBe('Put it right or sell')
    expect(manageName({ ...cafe, ways })).toBe('Grow it')
    expect(manageName({ ...flat, ways: [proper], works: { level: 1, started: 1, left: 1, stopped: true } })).toBe('Finish the work or sell')
    expect(manageName(flat)).toBe('Sell it')
    expect(manageName(cafe)).toBeNull()
  })
  it('waits for the start of a player\'s own turn, and says so', () => {
    expect(manageShut(now, me)).toBeNull()
    expect(manageShut({ ...now, turnId: 'bea' }, me)).toBe("It is Bea's turn. You can do things up or sell them on yours, before you roll.")
    expect(manageShut({ ...now, phase: 'card' }, me)).toContain('You have rolled.')
  })
  it('explains a thing that cannot be sold in a hurry', () => {
    expect(saleShut({ ...flat, quick: undefined, mortgage: 100_000 })).toBe('A quick sale would not clear the mortgage.')
    expect(saleShut({ ...flat, mortgage: 10_000 })).toBeNull()
    expect(saleShut({ ...flat, tied: true })).toContain('in the first five rounds')
    expect(manageName({ ...flat, tied: true })).toBeNull()
  })
})

it('names each way, and the rival whose people would be hired', () => {
  expect([proper, cheap].map((way, i) => wayName(flat, way, i, now))).toEqual(['Do it properly', 'Do it for less'])
  expect([proper, cheap].map((way, i) => wayName(cafe, way, i, now))).toEqual(['Take on people of your own', "Hire Bea's people"])
})

it('says what a way costs in time and in risk', () => {
  expect(wayFacts(flat, proper, me)).toEqual(['Adds £7,800 to each payday once it is finished. That makes up for the cost in 4 paydays.', '20% chance of overrunning, which costs half as much again.'])
  expect(wayFacts(flat, { ...proper, risk: 0 }, { ...me, builder: true })[1]).toBe('You were sent a builder, so it cannot overrun.')
  expect(wayFacts(cafe, { ...proper, risk: 0 }, me)).toEqual(['Adds £7,800 to each payday. That makes up for the cost in 4 paydays.'])
})

describe('a quick sale', () => {
  it('is set against what the thing would have gone on paying', () => {
    expect(saleFacts(now, me, flat)).toEqual(['It is worth £130,000. A quick sale pays less.', 'Each payday would be £26,000 smaller. Keep it and you have as much in about 4 paydays.'])
    expect(saleFacts(now, me, { ...flat, cashflow: -900, mortgage: 5000 })).toEqual(['It is worth £130,000. A quick sale pays less, and the £5,000 mortgage comes out of it.', 'Each payday would be £900 bigger.'])
  })
  it('goes by the number of shares', () => {
    const shares = holding({ kind: 'shares', price: 25, qty: 2000, cashflow: 10_000, mortgage: 0, quick: 35_000 })
    expect(quickSale(shares, 500).net).toBe(8750)
    expect(saleFacts(now, me, shares, 500)[1]).toBe('Each payday would be £2,500 smaller. Keep them and you have as much in about 4 paydays.')
  })
  it('does not say it pays less when it pays in full', () => {
    const shares = holding({ kind: 'shares', price: 20, worth: 25, qty: 2000, cashflow: 0, mortgage: 0, quick: 50_000 })
    expect(saleFacts(now, me, shares)).toEqual(['They are worth £50,000. A quick sale pays all of that.'])
    expect(saleFacts(now, me, shares, 1)).toEqual(['It is worth £25. A quick sale pays all of that.'])
    expect(saleFacts(now, me, { ...shares, quick: 35_000 })[0]).toBe('They are worth £50,000. A quick sale pays less.')
  })
  it('says when it is all the dream still needs, counting what was put down', () => {
    const enough = 'That would be all the money Starbonne still needs.'
    const near = (patch: object) => saleFacts(now, { ...me, cash: 6_800_000, ...patch }, flat)
    expect(near({})).not.toContain(enough)
    expect(near({ cash: 6_909_000 })).toContain(enough)
    expect(near({ reserved: 150_000 })).toContain(enough)
    expect(near({ cash: 6_909_000, dreamTurn: 4 })).not.toContain(enough)
  })
})

describe('what is said once it is done', () => {
  const sale = { turnNo: 1, before: flat, sum: 91_000, sold: 1 }
  const owning = (...holdings: (typeof flat)[]) => player({ holdings })
  it('waits until the thing has gone', () => {
    expect(askedNews(sale, now, owning(flat))).toBeNull()
    expect(askedNews(sale, now, owning())).toBe('You sold Flat above a chippy for £91,000.')
    expect(askedNews(sale, { ...now, turnNo: 2 }, owning())).toBeNull()
  })
  it('counts shares', () => {
    const shares = holding({ kind: 'shares', name: 'Thruppenny Energy', qty: 2000 })
    expect(askedNews({ ...sale, before: shares, sum: 8750, sold: 500 }, now, owning({ ...shares, qty: 1500 }))).toBe('You sold 500 shares in Thruppenny Energy for £8,750.')
  })
  it('tells work that has started from a business that has grown at once', () => {
    const works = { level: 1, started: 1, left: 2 }
    const asked = { turnNo: 1, before: flat, sum: 31_200 }
    expect(askedNews(asked, now, owning(flat))).toBeNull()
    expect(askedNews(asked, now, owning({ ...flat, works }))).toBe('Work has started on Flat above a chippy, for £31,200.')
    expect(askedNews({ ...asked, before: { ...flat, works: { ...works, stopped: true } } }, now, owning({ ...flat, works }))).toContain('Work has started')
    expect(askedNews({ ...asked, before: cafe }, now, owning({ ...cafe, cashflow: 352_500 }))).toBe('Garden centre cafe now pays you £352,500 each payday, for £31,200.')
  })
})

it('sums up an arrival, with whatever was paid off', () => {
  const carried = { paid: 331_000, cleared: 12_400, loans: ['Car finance', 'Bank loan'] }
  expect(arrivalLines(player(), carried)).toEqual(['The first, £331,000, has paid off the £12,400 you owed (Car finance and Bank loan). The rest is in your cash. Your salary and monthly expenses have stopped.'])
  expect(arrivalLines(player({ home: 1, cover: true }), { paid: 331_000, cleared: 0, loans: [] })).toEqual([
    'The first, £331,000, is already in your cash. Your salary and monthly expenses have stopped.', 'Your home is yours outright and your insurance will halve one overrun or court award.',
  ])
})

it('says on arrival why there are more shares than there were', () => {
  const said = 'Your shares have multiplied, to keep up with everything else you own.'
  const carried = { paid: 331_000, cleared: 0, loans: [] }
  expect(arrivalLines(player({ holdings: [holding({ kind: 'shares' })] }), carried)).toContain(said)
  expect(arrivalLines(player({ holdings: [flat] }), carried)).not.toContain(said)
})
