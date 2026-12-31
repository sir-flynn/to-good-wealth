import { expect, it } from 'vitest'
import type { GameState } from '../../net/protocol'
import { player, state } from '../../ui/logic/testState'
import { makesRoom } from './room'

const table = (patch: Partial<GameState>) => state([player({ id: 'me' }), player({ id: 'bea' })], { turnId: 'bea', waiting: [], ...patch })

it('folds the sheet for a ceremony, and never in front of a move', () => {
  expect(makesRoom(table({}), 'me', null)).toBe(false)
  expect(makesRoom(table({}), 'me', 'bea')).toBe(true)
  expect(makesRoom(table({ turnId: 'me' }), 'me', 'me')).toBe(true) // their own: they have only just answered
  expect(makesRoom(table({ turnId: 'me' }), 'me', 'bea')).toBe(false)
  expect(makesRoom(table({ waiting: ['me', 'bea'] }), 'me', 'bea')).toBe(false)
  expect(makesRoom(table({ phase: 'over' }), 'me', 'bea')).toBe(false)
})

it('leaves a question to the table in view, even at a ceremony of their own', () => {
  expect(makesRoom(table({ call: { byId: 'bea', yes: ['bea'], waiting: ['me'] } }), 'me', 'me')).toBe(false)
  expect(makesRoom(table({ pause: { byId: 'bea', agreed: ['bea'], on: false, until: 0 } }), 'me', 'me')).toBe(false)
})
