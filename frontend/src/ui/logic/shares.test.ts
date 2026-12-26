import { expect, test } from 'vitest'
import { maxShares, pricePosition, stepFor } from './shares'

test('buys only as many shares as the cash covers', () => {
  expect(maxShares(1000, 30)).toBe(33)
  expect(maxShares(29, 30)).toBe(0)
  expect(maxShares(-5, 30)).toBe(0)
  expect(maxShares(5_000_000, 1)).toBe(1_000_000)
})

test('steps in round numbers that suit the maximum', () => {
  expect([1, 20, 45, 100, 700, 3000].map(stepFor)).toEqual([1, 1, 2, 5, 20, 100])
})

test('places a price within its usual range', () => {
  expect(pricePosition(5, 5, 40)).toBe(0)
  expect(pricePosition(50, 5, 40)).toBe(1)
  expect(pricePosition(5, 5, 5)).toBe(0.5)
})
