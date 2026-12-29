import { expect, it } from 'vitest'
import { shiftInside } from './useKeepInside'

it('moves a bubble only as far as it needs to go', () => {
  const room = { left: 100, right: 500 }
  expect(shiftInside({ left: 400, right: 640 }, room)).toBe(-148)
  expect(shiftInside({ left: 90, right: 330 }, room)).toBe(18)
  expect(shiftInside({ left: 300, right: 700 }, { left: 280, right: 640 })).toBe(-12) // too wide to fit, so it keeps its beginning
})
