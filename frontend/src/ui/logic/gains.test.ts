import { describe, expect, it } from 'vitest'
import type { Taxes } from '../../net/protocol'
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
  it('is off what a buyer brings', () => {
    expect(offerValue(card({ kind: 'market', mult: 140, sale: { gain: 1, free: 0, tax: 1, net: 640_000 } }), holding())).toBe(640_000)
  })
})
