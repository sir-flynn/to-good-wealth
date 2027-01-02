import { expect, it } from 'vitest'
import type { GameState } from '../../net/protocol'
import { state } from '../../ui/logic/testState'
import { isNeeded } from './needed'

const NOW = 1_000_000
const table = (more: Partial<GameState> = {}) => state([], { phase: 'roll', turnId: 'me', waiting: [], deadline: 0, ...more })

it('leaves a player free to look round while others play', () => {
  expect(isNeeded(table({ turnId: 'you' }), 'me', NOW)).toBe(false)
  expect(isNeeded(table({ turnId: 'you', deadline: NOW + 1000 }), 'me', NOW)).toBe(false)
  expect(isNeeded(null, 'me', NOW)).toBe(false)
  expect(isNeeded(table(), null, NOW)).toBe(false)
})

it('leaves them free on their own turn, until the clock has nearly run out', () => {
  expect(isNeeded(table(), 'me', NOW)).toBe(false)
  expect(isNeeded(table({ deadline: NOW + 60_000 }), 'me', NOW)).toBe(false)
  expect(isNeeded(table({ deadline: NOW + 29_000 }), 'me', NOW)).toBe(true)
})

it('needs them when others wait for them to answer a card', () => {
  const card = (more: Partial<GameState>) => table({ phase: 'card', turnId: 'you', ...more })
  expect(isNeeded(card({ waiting: ['me'] }), 'me', NOW)).toBe(true)
  expect(isNeeded(card({ waiting: ['them'] }), 'me', NOW)).toBe(false)
  expect(isNeeded(card({ turnId: 'me', waiting: ['me'] }), 'me', NOW)).toBe(false)
})

it('needs them for a pause that somebody has asked for, until they have agreed to it', () => {
  const pause = (agreed: string[], on = false) => table({ turnId: 'you', pause: { byId: 'you', agreed, on, until: NOW + 60_000 } })
  expect(isNeeded(pause(['you']), 'me', NOW)).toBe(true)
  expect(isNeeded(pause(['you', 'me']), 'me', NOW)).toBe(false)
  expect(isNeeded(pause(['you'], true), 'me', NOW)).toBe(false)
})

it('needs them for a vote to call time, until they have answered', () => {
  const vote = (waiting: string[]) => table({ turnId: 'you', call: { byId: 'you', waiting } as GameState['call'] })
  expect(isNeeded(vote(['me']), 'me', NOW)).toBe(true)
  expect(isNeeded(vote(['them']), 'me', NOW)).toBe(false)
})
