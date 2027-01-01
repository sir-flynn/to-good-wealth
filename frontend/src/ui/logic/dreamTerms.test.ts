import { expect, it } from 'vitest'
import { dreamTerms } from './dreamTerms'

it('asks for a deposit on a dream to own', () => {
  expect(dreamTerms({ value: 120_000_000, price: 6_250_000 })).toEqual({ value: 'Worth £120m in this game', pay: '£6.25m deposit' })
})

it('sets money aside for a dream that costs something every year', () => {
  expect(dreamTerms({ value: 200_000, yearly: true, price: 6_000_000 })).toEqual({ value: '£200k a year in this game', pay: '£6m set aside' })
})
