import { expect, test } from 'vitest'
import { closingNews, justKnown, scoreLine } from './fame'
import { isCrowded } from './decisions'
import { standings } from './standings'
import { playerStatus } from './status'
import { player, state } from './testState'

test('says how long the game has to run, and who is holding it up', () => {
  const [me, bea] = [player({ ring: 'outer' }), player({ id: 'bea', name: 'Bea' })]
  const news = (players: ReturnType<typeof player>[], least: number, most: number) => closingNews(state(players, { closing: { least, most } }))
  expect(closingNews(state([me]))).toBe('')
  expect(news([me, bea], 5, 11)).toBe('The game ends once Bea has left The Grind, and not for another 5 rounds at least. It ends in 11 rounds whatever happens.')
  expect(news([me, bea], 0, 1)).toBe('This is the last round.')
  expect(news([me, bea], 0, 3)).toBe('The game ends once Bea has left The Grind. It ends in 3 rounds whatever happens.')
  expect(news([me], 5, 11)).toBe('The game ends in 5 rounds.')
  expect(news([me], 1, 7)).toBe('This is the last round.')
})

const fame = { reputation: 40, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 5, past: [] }

test('says that people know somebody once, and once more on the turn after their dream', () => {
  const rolling = (turnNo: number) => state([], { phase: 'roll', turnNo })
  const known = player({ ring: 'outer', escapedTurn: 5, fame })
  expect([5, 7, 9].map((turn) => justKnown(rolling(turn), known))).toEqual([true, false, false])
  expect([5, 7, 9].map((turn) => isCrowded(rolling(turn), known))).toEqual([true, false, false])
  expect(justKnown(rolling(9), { ...known, dreamTurn: 8 })).toBe(false)

  const bought = player({ ring: 'outer', escapedTurn: 2, dreamTurn: 5, fame })
  expect(justKnown(rolling(7), bought)).toBe(true)
  expect(isCrowded(rolling(7), bought)).toBe(true)
  expect(justKnown(rolling(7), { ...bought, rolled: 5 })).toBe(true) // bought on a card, after a roll
  expect(justKnown(rolling(5), { ...bought, rolled: 3 })).toBe(false) // bought from afar, which is news enough for one turn
  for (const now of [justKnown, isCrowded]) expect(now(rolling(9), { ...bought, rolled: 7 })).toBe(false) // an ordinary landing came between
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
})
