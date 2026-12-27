import { expect, it } from 'vitest'
import { isSettled } from './useUnfold'

it('ignores the second half of a double tap on the button that opened something', () => {
  expect(isSettled(1000, 1000)).toBe(false)
  expect(isSettled(1000, 1450)).toBe(false)
  expect(isSettled(1000, 1451)).toBe(true)
})
