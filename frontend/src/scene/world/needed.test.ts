import { expect, it } from 'vitest'
import { isNeeded } from './needed'

const NOW = 1_000_000
const table = { phase: 'roll', turnId: 'me', waiting: [] as string[], deadline: 0 } as const

it('leaves a player free to look round while others play', () => {
  expect(isNeeded({ ...table, turnId: 'you' }, 'me', NOW)).toBe(false)
  expect(isNeeded({ ...table, turnId: 'you', deadline: NOW + 1000 }, 'me', NOW)).toBe(false)
  expect(isNeeded(null, 'me', NOW)).toBe(false)
  expect(isNeeded(table, null, NOW)).toBe(false)
})

it('leaves them free on their own turn, until the clock has nearly run out', () => {
  expect(isNeeded(table, 'me', NOW)).toBe(false)
  expect(isNeeded({ ...table, deadline: NOW + 60_000 }, 'me', NOW)).toBe(false)
  expect(isNeeded({ ...table, deadline: NOW + 20_000 }, 'me', NOW)).toBe(true)
})

it('needs them when others wait for them to answer a card', () => {
  const card = { ...table, phase: 'card', turnId: 'you', waiting: ['me'] } as const
  expect(isNeeded({ ...card, waiting: ['me'] }, 'me', NOW)).toBe(true)
  expect(isNeeded({ ...card, waiting: ['them'] }, 'me', NOW)).toBe(false)
  expect(isNeeded({ ...card, turnId: 'me', waiting: ['me'] }, 'me', NOW)).toBe(false)
})
