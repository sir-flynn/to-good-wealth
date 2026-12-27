import { expect, it } from 'vitest'
import type { Player, Score } from '../../net/protocol'
import { dreamJustWon, lastTurn, placeOf, roundsLeft, whyWon } from './closing'
import { player, state } from './testState'

const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const grinding = player({ id: 'ada', name: 'Ada' })
const score = (who: Player, total: number, reputation = 0): Score => ({ playerId: who.id, name: who.name, freedom: 0, dream: 0, stamps: 0, reputation, total })

it('counts down in few words, and makes the last round plain', () => {
  const left = (players: Player[], least: number, most: number) => roundsLeft(state(players, { closing: { least, most } }))
  expect(left([me, bea], 8, 14)).toBe('8 rounds left')
  expect(left([me, grinding], 8, 14)).toBe('8 to 14 rounds left')
  expect(left([me, grinding], 0, 6)).toBe('Up to 6 rounds left')
  expect(left([me, grinding], 0, 1)).toBe('Last round')
  expect(left([me, bea], 1, 7)).toBe('Last round')
  expect(roundsLeft(state([me]))).toBe('')
})

it('says who still has a turn in the last round', () => {
  const closing = { least: 1, most: 1 }
  const turn = (turnId: string, who = me) => lastTurn(state([bea, who], { turnId, closing }), who)
  expect(turn('me')).toBe('This is your last turn.')
  expect(turn('bea')).toContain('one more turn')
  expect(turn('bea', { ...me, skipTurns: 1 })).toContain('had your last turn')
  expect(lastTurn(state([me, bea], { turnId: 'bea', closing }), me)).toContain('had your last turn')
  expect(lastTurn(state([me, bea], { closing: { least: 2, most: 8 } }), me)).toBeNull()
})

it('tells a player once about somebody else\'s dream, while it is news', () => {
  const now = (turnNo: number) => state([me, { ...bea, dreamTurn: 20 }], { turnNo })
  expect(dreamJustWon(now(20), me, [])?.id).toBe('bea')
  expect(dreamJustWon(now(20), me, ['bea'])).toBeUndefined()
  expect(dreamJustWon(now(23), me, [])).toBeUndefined()
  expect(dreamJustWon(now(20), bea, [])).toBeUndefined()
})

it('says why the winner won', () => {
  const first = { ...bea, dreamTurn: 20 }
  const second = { ...me, dreamTurn: 24 }
  const over = (scores: Score[], myId: string) => whyWon(state([first, second], { phase: 'over', scores }), myId)
  expect(over([score(bea, 180), score(me, 150)], 'me')).toBe('The most points wins. You came 2nd of 2, with 150.')
  expect(over([score(bea, 180), score(me, 150)], 'bea')).toBe('The most points wins. Marlowe came next, with 150.')
  expect(over([score(me, 180), score(bea, 150)], 'bea')).toBe('You were first to a dream, but the most points wins. You came 2nd of 2, with 150.')
  expect(over([score(me, 150, 60), score(bea, 150, 50)], 'me')).toBe('The most points wins. You and Bea were level, and the better reputation settled it.')
  expect(over([score(bea, 150), score(me, 150)], 'me')).toBe('The most points wins. Bea and you were level, and the earlier dream settled it.')
  expect(over([], 'me')).toBeNull()
  expect(placeOf(state([me], { scores: [score(bea, 2), score(me, 1)] }), 'me')).toBe('2nd of 2')
})
