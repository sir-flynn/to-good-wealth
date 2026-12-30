import { describe, expect, it } from 'vitest'
import type { Abroad, Taxes } from '../../net/protocol'
import { quickSale, saleLine, shareSale } from './gains'
import { offerValue } from './offers'
import { card, holding } from './testState'

const taxes = (patch: Partial<Taxes> = {}): Taxes => ({ free: 3000, rate: 24, lowerRate: 18, ...patch })
// The same as in TestTaxCannotBeCutUp, in gains_test.go: 1,000 shares at £300 that cost £100.
const shares = holding({ kind: 'shares', qty: 1000, mortgage: 0, worth: 300, quick: 252_720, quickTax: 47_280, base: 100_000 })

describe('the tax on a sale', () => {
  it('is worked out for some shares as the server does for all of them', () => {
    expect(shareSale(shares, 1000, taxes())).toEqual({ gain: 200_000, free: 3000, tax: 47_280, net: 252_720 })
    expect(shareSale(shares, 100, taxes())).toEqual({ gain: 20_000, free: 3000, tax: 4080, net: 25_920 })
    expect(shareSale(shares, 100, taxes({ free: 0, losses: 20_000 })).tax).toBe(0)
    expect(quickSale(shares, 100, taxes()).net).toBe(25_920)
  })
  it('is said before anybody chooses', () => {
    expect(saleLine({ gain: 403_000, free: 3000, tax: 96_000, net: 640_000 })).toBe('You get £640,000 after £96,000 tax.')
    expect(saleLine({ gain: -5000, free: 0, tax: 0, net: 9000 })).toContain('It has lost £5,000')
    expect(saleLine({ gain: 2000, free: 2000, tax: 0, net: 9000 })).toContain('within what is free')
    expect(saleLine({ gain: 0, free: 0, tax: 0, net: 9000 })).toContain('gained nothing')
  })
  // As in TestWhatAThingCostIsAlwaysShown: bought here, so nothing has been gained until the price moves.
  it('is on the gain alone, for some of what was bought here', () => {
    const bought = holding({ kind: 'shares', qty: 15_000, mortgage: 0, worth: 20, quick: 300_000, quickTax: 0, base: 300_000 })
    expect(quickSale(bought, 7500, taxes())).toEqual({ gain: 0, free: 0, tax: 0, net: 150_000 })
  })
  it('is a loss on something that goes for less than it cost', () => {
    const { gain, tax } = quickSale(holding({ kind: 'business', mortgage: 100_000, quick: 600_000, quickTax: 0, base: 1_000_000 }), 1, taxes())
    expect([gain, tax]).toEqual([-300_000, 0])
  })
  it('is only a warning to somebody who lives abroad, and only where it is true', () => {
    const abroad: Abroad = { place: '', costs: 0, brings: 0, days: 0, limit: 90, left: 3, due: 0, year: 4 }
    const away = taxes({ abroad })
    const mill = holding({ kind: 'business', mortgage: 0, quick: 700_000, base: 100_000, quickAway: 107_460 })
    expect(saleLine(quickSale(mill, 1, away), abroad)).toBe('You live abroad, so there is no tax. If you come home too soon, there is £107,460.')
    expect(saleLine(quickSale(mill, 1, away), { ...abroad, left: 0 })).toContain('If you spend too many days in Britain this year, there is £107,460.')
    const since = quickSale({ ...mill, quickAway: undefined, since: true }, 1, away)
    expect(saleLine(since, abroad)).toBe('You bought it after you moved abroad, so there is no tax, now or later.')
    const all = { ...shares, quick: 300_000, quickTax: 0 }
    expect(quickSale(all, 100, away)).toEqual({ gain: 20_000, free: 3000, tax: 0, net: 30_000, away: 4080 })
    expect(quickSale({ ...all, since: true }, 100, away)).toEqual({ gain: 20_000, free: 0, tax: 0, net: 30_000, never: true })
  })
  it('is off what a buyer brings', () => {
    expect(offerValue(card({ kind: 'market', mult: 140, sale: { gain: 1, free: 0, tax: 1, net: 640_000 } }), holding())).toBe(640_000)
  })
})
