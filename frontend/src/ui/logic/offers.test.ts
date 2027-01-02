import { expect, test } from 'vitest'
import { offerValue, sellable, shareProfit, wantsTied } from './offers'
import { card, holding, player } from './testState'

const market = card({ kind: 'market', class: 'flat', mult: 135 })
const shares = card({ kind: 'shares', class: 'DRZL', price: 40 })
const drizzle = holding({ id: 's', kind: 'shares', class: 'DRZL', price: 15, mortgage: 0, qty: 100 })

test('pays the rounded-down offer less the mortgage, never below nothing', () => {
  expect(offerValue(market, holding())).toBe(45_001)
  expect(offerValue(card({ kind: 'market', mult: 80 }), holding())).toBe(0)
})

test('pays the price of the day for shares', () => {
  expect(offerValue(shares, drizzle, 50)).toBe(2000)
  expect(shareProfit(shares, drizzle, 50)).toBe(1250)
})

test('offers only what the card asks for', () => {
  const me = player({ holdings: [holding(), drizzle] })
  expect(sellable(market, me).map((h) => h.id)).toEqual(['h'])
  expect(sellable(shares, me).map((h) => h.id)).toEqual(['s'])
  expect(sellable(card({ kind: 'bill' }), me)).toEqual([])
})

test('does not offer what somebody began with until the server says they may sell it', () => {
  const me = player({ holdings: [holding({ tied: true }), holding({ id: 'bought' })] })
  expect(sellable(market, me).map((h) => h.id)).toEqual(['bought'])
  expect(wantsTied(market, me)).toBe(true)
  expect(wantsTied(market, player({ holdings: [holding()] }))).toBe(false)
})

test('offers one particular thing in The Good Life, and nothing to a card from The Grind', () => {
  const me = player({ ring: 'outer', holdings: [holding(), holding({ id: 'other' }), drizzle] })
  expect(sellable({ ...market, holdingId: 'other' }, me).map((h) => h.id)).toEqual(['other'])
  expect(sellable(market, me)).toEqual([])
  expect(sellable(shares, me)).toEqual([])
})
