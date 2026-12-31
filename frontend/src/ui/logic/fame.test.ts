import { expect, test } from 'vitest'
import { justKnown } from './fame'
import { isCrowded } from './decisions'
import { standings } from './standings'
import { playerStatus } from './status'
import { player, score, state } from './testState'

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
  expect(standings(state([bea, me]))[0].id).toBe('me')
  expect(standings(state([me, bea], { scores: [score('bea', 'Bea'), score('me', '')] }))[0].id).toBe('bea')
})
