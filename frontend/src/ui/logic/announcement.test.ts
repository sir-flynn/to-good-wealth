import { expect, it } from 'vitest'
import { announcement } from './announcement'
import { player, state } from './testState'

const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })

it('tells everybody of a dream bought before a roll, when there is no card to say so', () => {
  const now = (dreamTurn?: number) => state([me, { ...bea, dreamTurn }], { phase: 'roll', turnId: 'bea', turnNo: 9 })
  expect(announcement(now(), 'me')).toBe("Bea's turn.")
  expect(announcement(now(9), 'me')).toBe('Bea won their dream, Starbonne. The game goes on, and the most points at the end wins.')
  expect(announcement(now(9), 'bea')).toBe('You won your dream, Starbonne. Roll to move.')
  expect(announcement(now(5), 'me')).toBe("Bea's turn.")
})
