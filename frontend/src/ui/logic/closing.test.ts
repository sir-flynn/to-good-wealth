import { expect, it } from 'vitest'
import type { GameState, Player, Result, Score } from '../../net/protocol'
import { sinceTheirRoll, turnsInRound, dreamJustWon, lastTurn, placeOf, standingNow, rollsLeft, turnsLeft, stageNews, clockJustStarted } from './closing'
import { headline, whyWon } from './verdict'
import { player, race, state } from './testState'

const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const grinding = player({ id: 'ada', name: 'Ada' })
const score = (who: Player, total: number, reputation = 0): Score => ({ playerId: who.id, name: who.name, freedom: 0, dream: 0, reputation, total })

it('says what is different about a round as it begins', () => {
  const news = (left: number, who = me) => stageNews(state([who, bea], { closing: { left } }), who)
  expect(stageNews(state([me, bea]), me)).toBeNull()
  expect(news(2)).toBe('The last lap. After this round everybody has one more turn. It is too late to start a lawsuit.')
  expect(news(2, player())).toBe('The last lap. After this round everybody has one more turn. Nobody lends anything now.')
  expect(news(1)).toContain('your last turn')
})

it('tells the table once that the last lap has been called, whatever called it', () => {
  const news = (closing: GameState['closing'], seen: string[] = []) => clockJustStarted(state([me], { closing }), seen)
  expect(news({ left: 2, total: 2, why: 'called' })).toBe(true)
  expect(news({ left: 2, total: 2, why: 'called' }, ['last-lap'])).toBe(false)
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

it('says who has the last round alone with two players, and counts the two turns in it', () => {
  const alone = (left: number, turnId: string, aloneId: string, patch: Partial<GameState> = {}) => state([bea, me], { turnId, closing: { left, total: 2, why: 'flag', firstId: aloneId === 'me' ? 'bea' : 'me', aloneId }, ...patch })
  expect(stageNews(alone(2, 'bea', 'me'), me)).toBe('The last lap. After this round you have the last one alone, with two turns and an extra payday. It is too late to start a lawsuit.')
  expect(stageNews(alone(2, 'me', 'bea'), me)).toContain('After this round Bea has the last one alone, with two turns and an extra payday.')
  const short = { ...me, finances: { ...me.finances, cashflow: -50 } }
  expect(stageNews(alone(2, 'bea', 'me', { players: [bea, short] }), short)).toContain('alone, with two turns. It is') // which would bring them nothing
  const till = { ...short, vat: { inTill: 340 } as NonNullable<Player['vat']> }
  expect(stageNews(alone(2, 'bea', 'me', { players: [bea, till] }), till)).toContain('and an extra payday')
  expect(lastTurn(alone(1, 'me', 'me'), me)).toBe('Last round. You have it alone, with two turns.')
  expect(lastTurn(alone(1, 'me', 'me', { race: race({ second: true }) }), me)).toBe('Last round. This is your last turn.')
  expect(lastTurn(alone(1, 'bea', 'bea'), me)).toBe('Last round. Bea has it alone, as you reached the flag.')
  expect(lastTurn(alone(1, 'me', 'bea'), me)).toContain('Bea has it alone') // the question that is left for whoever sits out
  const left = (rounds: number, turnId: string, aloneId: string, patch: Partial<GameState> = {}) => turnsLeft(alone(rounds, turnId, aloneId, patch), me)
  expect([left(2, 'bea', 'me'), left(2, 'me', 'me'), left(1, 'me', 'me'), left(1, 'me', 'me', { race: race({ second: true }) })]).toEqual([3, 3, 2, 1])
  expect([left(2, 'bea', 'bea'), left(2, 'me', 'bea'), left(1, 'bea', 'bea'), left(1, 'me', 'bea')]).toEqual([1, 1, 0, 0])
  expect(turnsLeft({ ...alone(1, 'me', 'bea'), players: [me] }, me)).toBe(1) // they have left, so nobody is alone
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

const ended = (scores: Score[], players: Player[], decided: Result['decided'] = 'freedom') =>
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
  expect(says(scores, 'me')).toBe('The most points wins. You came 2nd of 3, with 150. Leaving The Grind made the biggest difference.')
  expect(says(scores, 'ada')).toBe('The most points wins. You came 3rd of 3, with 50. Leaving The Grind made the biggest difference.')
  expect(whyWon(ended([score(bea, 150), score(me, 150)], [me], 'dream'), 'me')).toContain('the earlier dream settled it')
  expect(says([score(me, 180), score(bea, 150)], 'me')).toContain('Bea was first to the flag')
})

it('gives nobody else the credit when the first to the flag left during play', () => {
  expect(whyWon(ended([score(grinding, 180), score(me, 150)], [me, grinding]), 'me')).toBe('The most points wins. You came 2nd of 2, with 150. Leaving The Grind made the biggest difference.')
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
  expect(over([score(me, 150, 60), score(bea, 150, 50)], 'me', 'kept')).toBe('You and Bea were level, and more from what they run settled it.')
  expect(over([score(bea, 150), score(me, 150)], 'me', 'cash')).toBe('Bea and you were level, and the most cash settled it.')
  expect(over([score(bea, 150), score(me, 150)], 'me', 'shared')).toBe('Nothing at all could tell them apart, so the win is shared.')
  expect(over([], 'me')).toBeNull()
  expect(placeOf(state([me], { scores: [score(bea, 2), score(me, 1)] }), 'me')).toBe('2nd of 2')
})

it('gives everybody with as many points the same place while the race is on', () => {
  const now = state([me], { scores: [score(bea, 30), score(me, 10), score(grinding, 10), score(player({ id: 'dot' }), 0)] })
  expect(['bea', 'me', 'ada', 'dot'].map((id) => standingNow(now, id))).toEqual(['1st of 4', 'level 2nd of 4', 'level 2nd of 4', '4th of 4'])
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
