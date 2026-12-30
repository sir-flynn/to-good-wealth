import { expect, test } from 'vitest'
import { closingNews, justKnown, scoreLine } from './fame'
import { isCrowded } from './decisions'
import { standings } from './standings'
import { playerStatus } from './status'
import { player, state } from './testState'

test('says how long the game has to run, and what that means', () => {
  const [me, bea] = [player({ ring: 'outer' }), player({ id: 'bea', name: 'Bea' })]
  const news = (players: ReturnType<typeof player>[], left: number, sealed = false) => closingNews(state(players, { closing: { left, sealed } }))
  expect(closingNews(state([me]))).toBe('')
  expect(news([me], 5)).toBe('The game ends in 5 rounds.')
  expect(news([me, bea], 9)).toBe('The game ends in 9 rounds. For the last 5, anybody still in The Grind may walk out.')
  expect(news([me, bea], 2, true)).toBe('The game ends in 2 rounds. The standings are sealed, so you see only your own points.')
  expect(news([me], 1, true)).toContain('This is the last round.')
})

const fame = { reputation: 40, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 5, past: [] }

test('says that people know somebody once, and until their first card if it was their dream that did it', () => {
  const rolling = (turnNo: number) => state([], { phase: 'roll', turnNo })
  const known = player({ ring: 'outer', escapedTurn: 5, fame })
  expect([5, 7, 9].map((turn) => justKnown(rolling(turn), known))).toEqual([true, false, false])
  expect([5, 7, 9].map((turn) => isCrowded(rolling(turn), known))).toEqual([true, false, false])
  expect(justKnown(rolling(9), { ...known, dreamTurn: 8 })).toBe(false)

  const bought = player({ ring: 'outer', escapedTurn: 2, dreamTurn: 5, fame })
  expect(justKnown(rolling(7), bought)).toBe(true)
  expect(isCrowded(rolling(7), bought)).toBe(true)
  const past = [{ turn: 7, title: '', change: 1, lesson: '' }]
  expect(justKnown(rolling(9), { ...bought, fame: { ...fame, past } })).toBe(false)
  expect(justKnown(rolling(9), player())).toBe(false)
})

test('gives a reputation as what somebody is up to only once they have their dream', () => {
  const status = (dreamTurn?: number) => playerStatus(player({ id: 'bea', ring: 'outer', fame, dreamTurn }), state([]), 'me')
  expect(status()).toBe('The Good Life')
  expect(status(5)).toBe('Reputation 40')
})

test('ranks by points once there are any', () => {
  const [me, bea] = [player({ ring: 'outer', cash: 9_000_000 }), player({ id: 'bea', name: 'Bea' })]
  const score = { name: '', freedom: 0, dream: 0, stamps: 3, reputation: 0, total: 3 }
  expect(standings(state([bea, me]))[0].id).toBe('me')
  expect(standings(state([me, bea], { scores: [{ ...score, playerId: 'bea' }, { ...score, playerId: 'me' }] }))[0].id).toBe('bea')
  expect(scoreLine({ ...score, playerId: 'me' }, state([me]))).toBe('3 for stamps')
  expect(scoreLine({ ...score, playerId: 'me', kept: 12 }, state([me]))).toBe('3 for stamps and 12 for what carries on')
})
