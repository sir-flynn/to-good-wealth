import { expect, it } from 'vitest'
import { latestChange } from './cash'

const payday = { change: 900, why: 'Payday' }
const bill = { change: -4200, why: 'The boiler gives up' }

it('gives the latest change on its own', () => {
  expect(latestChange()).toBeUndefined()
  expect(latestChange([payday])).toEqual(payday)
  expect(latestChange([payday, { change: 3000, why: 'Bank loan' }, bill])).toEqual(bill)
})

it('counts what was found to meet a cost, so the sum is what the cash really did', () => {
  const claim = { change: 3700, why: 'Claim on Home cover', toward: 'cover' as const }
  const loan = { change: 1000, why: 'Bank loan', toward: 'loan' as const }
  expect(latestChange([payday, claim, bill])).toEqual({ change: -500, why: 'The boiler gives up, after £3,700 of cover' })
  expect(latestChange([claim, loan, bill])).toEqual({ change: 500, why: 'The boiler gives up, after £3,700 of cover and a £1,000 loan' })
  expect(latestChange([claim, bill, payday])).toEqual(payday)
})
