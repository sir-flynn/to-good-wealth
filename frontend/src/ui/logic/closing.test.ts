import { expect, it } from 'vitest'
import type { GameState, Player, Result, Score } from '../../net/protocol'
import { sinceTheirRoll, turnsInRound, dreamJustWon, lastTurn, placeOf, roundsLeft, rollsLeft, turnsLeft, stageNews, clockJustStarted } from './closing'
import { headline, whyWon } from './verdict'
import { player, state } from './testState'

const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const grinding = player({ id: 'ada', name: 'Ada' })
const score = (who: Player, total: number, reputation = 0): Score => ({ playerId: who.id, name: who.name, freedom: 0, dream: 0, stamps: 0, reputation, total })

it('counts down in few words, and makes the last round plain', () => {
  const left = (rounds: number) => roundsLeft(state([me, bea], { closing: { left: rounds } }))
  expect(left(8)).toBe('8 rounds left')
  expect(left(1)).toBe('Last round')
  expect(roundsLeft(state([me]))).toBe('')
})

it('says what is different about a round as it begins', () => {
  const news = (left: number, who = me, sealed = false) => stageNews(state([who, bea], { closing: { left, sealed } }), who)
  expect(stageNews(state([me, bea]), me)).toBeNull()
  expect(news(2)).toBe('The last lap: everybody has one more turn after this round. It is too late to start a lawsuit.')
  expect(news(2, player())).toBe('The last lap: everybody has one more turn after this round. Nobody lends anything now.')
  expect(news(2, me, true)).toContain('only your own points')
  expect(news(1, me, true)).toContain('your last turn')
})

it('tells the table once that the last lap has been called, whatever called it', () => {
  const news = (closing: GameState['closing'], seen: string[] = []) => clockJustStarted(state([me], { closing }), seen)
  expect(news({ left: 2, total: 2, why: 'called' })).toBe(true)
  expect(news({ left: 2, total: 2, why: 'called' }, ['countdown'])).toBe(false)
  expect(news({ left: 1, total: 2, why: 'flag' })).toBe(true)
  expect(news({ left: 0, total: 2, why: 'flag' })).toBe(false)
  expect(news(null)).toBe(false)
})

it('says who still has a turn in the last round', () => {
  const closing = { left: 1 }
  const turn = (turnId: string, who = me) => lastTurn(state([bea, who], { turnId, closing }), who)
  expect(turn('me')).toBe('Last round. This is your last turn.')
  expect(turn('bea')).toContain('one more turn')
  expect(turn('bea', { ...me, skipTurns: 1 })).toContain('had your last turn')
  expect(lastTurn(state([me, bea], { turnId: 'bea', closing }), me)).toContain('had your last turn')
  expect(lastTurn(state([me, bea], { closing: { left: 2 } }), me)).toBeNull()
})

it('tells a player once about somebody else\'s dream, while it is news', () => {
  const now = (turnNo: number) => state([me, { ...bea, dreamTurn: 20 }], { turnNo })
  expect(dreamJustWon(now(20), me, [])?.id).toBe('bea')
  expect(dreamJustWon(now(20), me, ['bea'])).toBeUndefined()
  expect(dreamJustWon(now(23), me, [])).toBeUndefined()
  expect(dreamJustWon(now(20), bea, [])).toBeUndefined()
})

it('counts the second turns of whoever is last in The Grind when it says how old news is', () => {
  const players = (outside: number, inside: number) => [...Array.from({ length: outside }, () => bea), ...Array.from({ length: inside }, () => grinding)]
  const turns = (outside: number, inside: number) => turnsInRound({ players: players(outside, inside) })
  expect([turns(0, 4), turns(2, 2), turns(4, 0)]).toEqual([4, 5, 4])
  expect([turns(3, 1), turns(5, 1), turns(3, 3)]).toEqual([5, 7, 8])
  const now = state([me, { ...bea, dreamTurn: 20 }, grinding], { turnNo: 24 })
  expect(dreamJustWon(now, me, [])?.id).toBe('bea')
})

it('takes something for news until a player has rolled on a later turn, however many turns that is', () => {
  const since = (rolled: number | undefined, turn: number, turnNo: number) => sinceTheirRoll(state([me, bea], { turnNo }), { ...me, rolled }, turn)
  expect(since(10, 10, 15)).toBe(true)
  expect(since(12, 10, 12)).toBe(false)
  expect(since(undefined, 10, 12)).toBe(true)
  expect(since(undefined, 10, 13)).toBe(false)
})

const ended = (scores: Score[], players: Player[], decided: Result['decided'] = 'stamps') =>
  state(players, {
    phase: 'over', closing: { left: 0, firstId: 'bea' },
    result: { winnerIds: [scores[0]?.playerId], scores, decided, loose: [], epilogues: [] },
    scores: scores.map((each) => ({ ...each, dreamTurn: { bea: 20, me: 24 }[each.playerId] })),
  })

it('says the same once somebody has left the final screen', () => {
  const says = (scores: Score[], myId: string) => {
    const [all, without] = [[bea, me, grinding], [me, grinding]].map((players) => whyWon(ended(scores, players), myId))
    expect(without).toBe(all)
    return all
  }
  const scores = [score(bea, 180), score(me, 150), score(grinding, 50)]
  expect(says(scores, 'me')).toBe('The most points wins. You came 2nd of 3, with 150. A fuller passport made the biggest difference.')
  expect(says(scores, 'ada')).toBe('The most points wins. You came 3rd of 3, with 50. A fuller passport made the biggest difference.')
  expect(whyWon(ended([score(bea, 150), score(me, 150)], [me], 'dream'), 'me')).toContain('the earlier dream settled it')
  expect(says([score(me, 180), score(bea, 150)], 'me')).toContain('Bea was first to the flag')
})

it('gives nobody else the credit when the first to the flag left during play', () => {
  expect(whyWon(ended([score(grinding, 180), score(me, 150)], [me, grinding]), 'me')).toBe('The most points wins. You came 2nd of 2, with 150. A fuller passport made the biggest difference.')
})

it('counts the turns a player can still have', () => {
  const left = (turnId: string, who: Player, rounds: number) => turnsLeft(state([bea, who], { turnId, closing: { left: rounds } }), who)
  expect(left('bea', me, 1)).toBe(1)
  expect(left('me', me, 1)).toBe(1)
  expect(left('bea', me, 3)).toBe(3)
  expect(left('bea', grinding, 3)).toBe(3)
  expect(left('bea', { ...me, skipTurns: 2 }, 2)).toBe(0)
  expect(turnsLeft(state([me, bea], { turnId: 'bea', closing: { left: 1 } }), me)).toBe(0)
})

it('says why the winner won', () => {
  const over = (scores: Score[], myId: string, decided: Result['decided'] = 'kept') => whyWon(ended(scores, [bea, me], decided), myId)
  const why = 'What they run made the biggest difference.'
  expect(over([score(bea, 180), score(me, 150)], 'me')).toBe(`The most points wins. You came 2nd of 2, with 150. ${why}`)
  expect(over([score(bea, 180), score(me, 150)], 'bea')).toBe(`The most points wins. Marlowe came next, with 150. ${why}`)
  expect(over([score(me, 180), score(bea, 150)], 'bea')).toBe(`You were first to the flag, but the most points wins. You came 2nd of 2, with 150. ${why}`)
  expect(over([score(me, 150, 60), score(bea, 150, 50)], 'me', 'reputation')).toBe('You and Bea were level, and the better reputation settled it.')
  expect(over([score(bea, 150), score(me, 150)], 'me', 'cash')).toBe('Bea and you were level, and the most cash settled it.')
  expect(over([score(bea, 150), score(me, 150)], 'me', 'shared')).toBe('Nothing at all could tell them apart, so the win is shared.')
  expect(over([], 'me')).toBeNull()
  expect(placeOf(state([me], { scores: [score(bea, 2), score(me, 1)] }), 'me')).toBe('2nd of 2')
  expect(placeOf(state([me], { closing: { left: 2, sealed: true }, scores: [score(me, 1)] }), 'me')).toBe('')
})

it('names everybody who shares a win, the reader first', () => {
  const now = ended([score(bea, 150), score(me, 150)], [bea, me], 'shared')
  const shared = { ...now, winnerId: 'bea', result: { ...now.result!, winnerIds: ['bea', 'me'] } }
  expect(headline(shared, 'me')).toBe('You and Bea share the win')
  expect(headline(shared, 'ada')).toBe('Bea and Marlowe share the win')
  expect(headline({ ...now, winnerId: 'me' }, 'me')).toBe('You win')
})

it('does not send anybody to a dream they have no roll left to reach', () => {
  const rolls = (phase: GameState['phase'], turnId = 'me') => rollsLeft(state([me, bea], { phase, turnId, closing: { left: 1 } }), me)
  expect(rolls('roll')).toBe(1)
  expect(rolls('card')).toBe(0)
  expect(rolls('roll', 'bea')).toBe(0)
})
