import { expect, test } from 'vitest'
import type { Landmark } from '../../net/protocol'
import { isLastQuestion, stillToSay } from './backing'
import { isFinished, onOffer } from './landmarks'
import { quarterCalled } from './quarters'
import { SOURCES, sourcesOf } from './points'
import { card, player, score, state } from './testState'

const landmark = (patch: Partial<Landmark>): Landmark => ({ id: 'ferry', name: 'The Ferry', does: '', parts: [], of: 3, ...patch })

test('a game with no quarters or landmarks yet has nothing to show for them', () => {
  const empty = state([player()])
  expect(quarterCalled(empty, 1)).toBeUndefined()
  expect(isFinished(empty, 'ferry')).toBe(false)
  expect(onOffer(empty)).toEqual([])
})

test('a landmark works once it is done, and only an open one is on offer', () => {
  const s = state([player()], { landmarks: [landmark({ done: 12 }), landmark({ id: 'tram', open: true }), landmark({ id: 'lookout' })] })
  expect(isFinished(s, 'ferry')).toBe(true)
  expect(isFinished(s, 'tram')).toBe(false)
  expect(onOffer(s).map(({ id }) => id)).toEqual(['tram'])
})

test('the last question waits for everybody who has not answered, whoever has the turn', () => {
  const s = state([player(), player({ id: 'ada' })], { card: card({ kind: 'backing' }), turnId: 'ada', waiting: ['me', 'ada'] })
  expect(isLastQuestion(s)).toBe(true)
  expect(stillToSay(s, 'me')).toBe(true)
  expect(stillToSay(s, 'me', { backing: { amount: 10, strength: 1, quarter: 2 } })).toBe(false)
  expect(stillToSay({ ...s, waiting: ['ada'] }, 'me')).toBe(false)
  expect(isLastQuestion(state([player()], { card: card({ kind: 'last' }) }))).toBe(false)
})

test('points in hand are never among where a total came from', () => {
  const mine = score('me', 'Marlowe', { freedom: 10, inHand: 20, total: 10 })
  expect(sourcesOf(mine).reduce((sum, { points }) => sum + points, 0)).toBe(mine.total)
  expect(sourcesOf({ ...mine, quarters: 20, total: 30 }).map(({ id }) => id)).toEqual(['freedom', 'quarters'])
  expect(new Set(SOURCES.map(({ id }) => id)).size).toBe(SOURCES.length)
})
