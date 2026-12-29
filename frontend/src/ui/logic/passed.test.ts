import { expect, it } from 'vitest'
import { announcement } from './announcement'
import { passedNews } from './passed'
import { playerStatus } from './status'
import { player, state } from './testState'

const bea = player({ id: 'bea', name: 'Bea', skipTurns: 2, skipWhy: 'redundancy' })

it('says why a turn was missed, and how many more will be', () => {
  const table = state([player(), bea], { phase: 'roll', passed: [{ playerId: 'bea', why: 'redundancy', left: 1 }] })
  expect(passedNews(table, 'me')).toEqual(['Bea missed a turn. They were made redundant. 1 more to miss.'])
  expect(passedNews(table, 'bea')).toEqual(['You missed a turn. You were made redundant. 1 more to miss.'])
  expect(announcement(table, 'me')).toBe('Bea missed a turn. They were made redundant. 1 more to miss. Your turn. Roll to move.')
})

it('says when they are back, and nothing of anybody who has left', () => {
  const passed = [{ playerId: 'bea', why: 'freshStart' as const, left: 0 }, { playerId: 'gone', left: 1 }]
  expect(passedNews(state([player(), bea], { passed }), 'me')).toEqual(['Bea missed a turn. Their money ran out, so they made a fresh start. They are back next turn.'])
  expect(passedNews(state([player()]), 'me')).toEqual([])
})

it('is on the line under their name', () => {
  expect(playerStatus(bea, state([player(), bea]), 'me')).toBe('Misses 2 turns, out of work')
  expect(playerStatus({ ...bea, skipTurns: 1, skipWhy: 'freshStart' }, state([player(), bea]), 'me')).toBe('Misses 1 turn, starting again')
})
