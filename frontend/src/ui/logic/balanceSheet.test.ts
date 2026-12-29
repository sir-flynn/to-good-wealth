import { expect, it } from 'vitest'
import { balanceSheet, incomeLines, spendingLines } from './balanceSheet'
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
  expect(sheet.assets.map(({ detail }) => detail)).toEqual(['£200 a month, £90,000 mortgage', '200 shares at £5', 'Growing, £200 a month'])
  expect(sheet.mortgages).toEqual({ count: 1, value: 90_000 })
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

it('says so when something costs money to keep', () => {
  const me = player({ holdings: [holding({ cashflow: -90 }), holding({ id: 'b', cashflow: 0, mortgage: 0 })] })
  expect(balanceSheet(state([me]), me).assets.map(({ detail }) => detail)).toEqual(['Costs £90 a month, £90,000 mortgage', 'No income'])
})

it('brings all loans to one line among what goes out, and adds up', () => {
  const partner = { name: 'Kit', job: 'vet', status: 'married' as const, since: 1, clues: [], wedding: 0, monthly: -50 }
  const loans = [{ id: 'car', name: 'Car finance', balance: 900, payment: 90 }, { id: 'bank', name: 'Bank loan', balance: 1000, payment: 100 }]
  const lines = spendingLines(player({ loans, partner, children: 2 }))
  expect(lines.map(({ label, value }) => [label, value])).toEqual([['Tax', 200], ['Living costs', 800], ['2 children', 180], ['Shared with Kit', -50], ['Loan payments', 190]])
})

it('names the job a salary is for, leaving initials alone', () => {
  const salary = (profession: string) => incomeLines(state([]), player({ profession }))[0].label
  expect(salary('Primary school teacher')).toBe('Salary as a primary school teacher')
  expect(salary('Electrician')).toBe('Salary as an electrician')
  expect(salary('GP')).toBe('Salary as a GP')
})

it('tells hotel stakes from the rest of a payday in The Good Life', () => {
  const me = player({ ring: 'outer', outerIncome: 104_000 })
  const now = state([me])
  expect(incomeLines(now, me).map(({ value }) => value)).toEqual([104_000])
  now.outer[1] = { kind: 'venture', label: 'Hotel', ownerId: 'me', price: 80_000, income: 4000 }
  expect(incomeLines(now, me).map(({ label, value }) => [label, value])).toEqual([['The Good Life', 100_000], ['1 hotel stake', 4000]])
})
