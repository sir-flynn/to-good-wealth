import { expect, it } from 'vitest'
import type { Player, Score } from '../../net/protocol'
import { dreamJustWon, lastTurn, placeOf, roundsLeft, turnsLeft, whyWon } from './closing'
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
  expect(turn('me')).toBe('Last round. This is your last turn.')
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

const ended = (scores: Score[], players: Player[]) =>
  state(players, {
    phase: 'over', closing: { least: 0, most: 0, firstId: 'bea' },
    scores: scores.map((each) => ({ ...each, dreamTurn: { bea: 20, me: 24 }[each.playerId] })),
  })

it('says the same once somebody has left the final screen', () => {
  const says = (scores: Score[], myId: string) => {
    const [all, without] = [[bea, me, grinding], [me, grinding]].map((players) => whyWon(ended(scores, players), myId))
    expect(without).toBe(all)
    return all
  }
  const scores = [score(bea, 180), score(me, 150), score(grinding, 50)]
  expect(says(scores, 'me')).toBe('The most points wins. You came 2nd of 3, with 150.')
  expect(says(scores, 'ada')).toBe('The most points wins. You came 3rd of 3, with 50.')
  expect(says([score(bea, 150), score(me, 150)], 'me')).toContain('the earlier dream settled it')
  expect(says([score(me, 180), score(bea, 150)], 'me')).toContain('Bea was first to a dream')
})

it('gives nobody else the credit when the first to a dream left during play', () => {
  expect(whyWon(ended([score(grinding, 180), score(me, 150)], [me, grinding]), 'me')).toBe('The most points wins. You came 2nd of 2, with 150.')
})

it('counts the turns a player can still have', () => {
  const left = (turnId: string, who: Player, least: number, most: number) => turnsLeft(state([bea, who], { turnId, closing: { least, most } }), who)
  expect(left('bea', me, 1, 1)).toBe(1)
  expect(left('me', me, 1, 1)).toBe(1)
  expect(left('bea', me, 3, 9)).toBe(3)
  expect(left('bea', grinding, 3, 9)).toBe(9)
  expect(left('bea', { ...me, skipTurns: 2 }, 2, 8)).toBe(0)
  expect(turnsLeft(state([me, bea], { turnId: 'bea', closing: { least: 1, most: 1 } }), me)).toBe(0)
})

it('says why the winner won', () => {
  const over = (scores: Score[], myId: string) => whyWon(ended(scores, [bea, me]), myId)
  expect(over([score(bea, 180), score(me, 150)], 'me')).toBe('The most points wins. You came 2nd of 2, with 150.')
  expect(over([score(bea, 180), score(me, 150)], 'bea')).toBe('The most points wins. Marlowe came next, with 150.')
  expect(over([score(me, 180), score(bea, 150)], 'bea')).toBe('You were first to a dream, but the most points wins. You came 2nd of 2, with 150.')
  expect(over([score(me, 150, 60), score(bea, 150, 50)], 'me')).toBe('The most points wins. You and Bea were level, and the better reputation settled it.')
  expect(over([score(bea, 150), score(me, 150)], 'me')).toBe('The most points wins. Bea and you were level, and the earlier dream settled it.')
  expect(over([], 'me')).toBeNull()
  expect(placeOf(state([me], { scores: [score(bea, 2), score(me, 1)] }), 'me')).toBe('2nd of 2')
})
