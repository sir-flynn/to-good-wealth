import { expect, test } from 'vitest'
import { figureStory, justKnown } from './fame'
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

test('says in the results what somebody became, to them and about them', () => {
  const fame = (why: string) => ({ reputation: 60, style: 'recluse' as const, name: 'The recluse', about: '', why, since: 1, past: [] })
  const of = (why: string, myId: string) => figureStory({ playerId: 'me', style: 'The recluse' }, [player({ fame: fame(why) })], myId)
  const why = 'You stayed in 9 times, and people noticed that you had not come.'
  expect(of(why, 'me')).toBe(`People know you as the recluse. ${why}`)
  expect(of(why, 'bea')).toBe('People know them as the recluse. They stayed in 9 times, and people noticed that they had not come.')
  expect(of('It comes from the job you had and the dream you chose.', 'bea')).toContain('the job they had and the dream they chose')
  expect(figureStory({ playerId: 'me', style: 'The recluse' }, [], 'bea')).toBe('People know them as the recluse.') // they have left
  expect(figureStory({ playerId: 'me', style: 'The builder' }, [player({ fame: fame(why) })], 'me')).toBe('People know you as the builder.') // played on since
  expect(figureStory({ playerId: 'me' }, [player()], 'me')).toBeNull()
})
