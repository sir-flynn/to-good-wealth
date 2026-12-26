import { expect, test } from 'vitest'
import { DICE_MS, rollMs } from './timing'

test('waits for the dice and then the piece, including past the start and never beyond two seconds of travel', () => {
  const roll = { seq: 1, playerId: 'me', dice: [4], ring: 'inner' as const, from: 22, to: 2 }
  expect(rollMs(roll)).toBe(DICE_MS + 1000)
  expect(rollMs({ ...roll, ring: 'outer', from: 0, to: 12 })).toBe(DICE_MS + 2000)
})
