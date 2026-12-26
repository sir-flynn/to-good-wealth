import { expect, it } from 'vitest'
import { balanceSheet } from './balanceSheet'
import { holding, player, state } from './testState'

it('takes what is owed from what is owned', () => {
  const me = player({
    cash: 3000,
    holdings: [
      holding({ id: 'a', price: 100_000, mortgage: 90_000 }),
      holding({ id: 'b', kind: 'shares', price: 5, qty: 200, mortgage: 0, cashflow: 0 }),
      holding({ id: 'c', kind: 'business', price: 12_000, mortgage: 0, stage: 1 }),
    ],
    loans: [{ id: 'bank', name: 'Bank loan', balance: 2000, payment: 200 }],
  })
  const sheet = balanceSheet(state([me]), me)
  expect(sheet).toMatchObject({ owned: 116_000, owed: 92_000, netWorth: 24_000 })
  expect(sheet.assets.map(({ detail }) => detail)).toEqual([undefined, '£200 a month', '200 shares at £5, No income', 'Growing, £200 a month'])
  expect(sheet.debts.map(({ label }) => label)).toEqual(['Mortgage', 'Bank loan'])
})

it('counts a bad buy at what it is worth, not what was paid', () => {
  const me = player({ cash: 0, holdings: [holding({ price: 60_000, worth: 50_000, mortgage: 55_000, cashflow: -90 })] })
  expect(balanceSheet(state([me]), me)).toMatchObject({ owned: 50_000, owed: 55_000, netWorth: -5000 })
})

it('sets a home against its mortgage', () => {
  const me = player({ cash: 1000, home: 200_000, loans: [{ id: 'home', name: 'Mortgage', balance: 160_000, payment: 800 }] })
  expect(balanceSheet(state([me]), me)).toMatchObject({ owned: 201_000, owed: 160_000, netWorth: 41_000 })
})

it('counts cash and hotel stakes in The Good Life, and nothing from before', () => {
  const me = player({ ring: 'outer', cash: 500_000, holdings: [holding()], loans: [{ id: 'car', name: 'Car', balance: 900, payment: 90 }] })
  const now = state([me])
  now.outer[1] = { kind: 'venture', label: 'Hotel', ownerId: 'me', price: 80_000, income: 4000 }
  expect(balanceSheet(now, me)).toMatchObject({ owned: 580_000, owed: 0, netWorth: 580_000 })
})
