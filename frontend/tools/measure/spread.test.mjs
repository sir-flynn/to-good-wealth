import { expect, it } from 'vitest'
import { isSlower, summary } from './spread.mjs'

it('gives the middle, the ends and the width of the middle half, whatever the order', () => {
  expect(summary([5, 1, 3, 2, 4])).toEqual({ least: 1, middle: 3, most: 5, spread: 2 })
  expect(summary([4, 1, 3, 2])).toEqual({ least: 1, middle: 2.5, most: 4, spread: 1.5 })
  expect(summary([7])).toEqual({ least: 7, middle: 7, most: 7, spread: 0 })
  expect(() => summary([])).toThrow('Nothing was measured')
})

it('is not misled by one bad start', () => {
  expect(summary([10, 10, 11, 11, 90]).spread).toBe(1)
})

it('calls a page slower only past twice the spread there was before', () => {
  const before = [9, 10, 11, 12, 13] // middle 11, spread 2
  expect(isSlower(before, [15, 15, 15])).toBe(false)
  expect(isSlower(before, [15.1, 15.1, 15.1])).toBe(true)
  expect(isSlower(before, [5, 5, 5])).toBe(false)
})
