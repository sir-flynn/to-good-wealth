import { expect, it } from 'vitest'
import type { GameState, Player, Score } from '../../net/protocol'
import { alongTheCourse, flagAt, flagWords, nextPoints, onTheWayOut, pointsForPay, secondTurn, stillOpen } from './race'
import { player, race, score, stamps, state } from './testState'

const fame = (reputation: number) => ({ reputation, style: 'builder' as const, name: '', about: '', why: '', since: 1, past: [] })
const table = (me: Player, mine: Partial<Score> = {}, patch: Partial<GameState> = {}) =>
  state([me, player({ id: 'bea', name: 'Bea' })], { race: race(), scores: [score('me', 'Marlowe', mine), score('bea', 'Bea')], ...patch })
const ways = (me: Player, mine: Partial<Score> = {}, patch: Partial<GameState> = {}) => nextPoints(table(me, mine, patch), me)

it('sends somebody in The Grind out of it, and says how much more they need', () => {
  expect(ways(player())).toEqual([expect.objectContaining({ id: 'freedom', points: 10, short: 'another £1,001 a month and you are out' })])
  const free = player({ finances: { passive: 2000, income: 4000, expenses: 1000, cashflow: 3000 } })
  expect(ways(free)[0].short).toBe('you leave next turn')
})

it('puts whatever is nearest first out there, and says what each thing takes', () => {
  const me = player({ ring: 'outer', cash: 5_000_000, stamps: stamps(5), fame: fame(49) })
  const all = ways(me, { pays: 190_000 })
  expect(all.map(({ id }) => id)).toEqual(['reputation', 'dream', 'kept'])
  expect(all.map(({ short }) => short)).toEqual(['reputation 49 of 50', 'your dream needs £2m and 3 more stamps', '£60k more a payday from what you run'])
  expect(all[2].words).toContain('pays £250k')
})

it('counts work that has been paid for, and says so', () => {
  const [kept] = ways(player({ ring: 'outer', dreamTurn: 1, fame: fame(100) }), { pays: 150_000, coming: 40_000 })
  expect(kept).toMatchObject({ id: 'kept', short: '£60k more a payday from what you run' })
  expect(kept.words).toContain('That counts the work you have paid for.')
})

it('has nothing left to say at the top of everything', () => {
  expect(ways(player({ ring: 'outer', dreamTurn: 1, fame: fame(100) }), { pays: 3_000_000 })).toEqual([])
})

it('names a comeback that is still open, and forgets one that has been made', () => {
  const lost = (back: boolean) => player({ ring: 'outer', dreamTurn: 1, fame: fame(100), comebacks: [{ kind: 'business', mark: 100_000, points: 5, back }] })
  expect(ways(lost(false), { pays: 3_000_000 })[0].words).toContain('have your things pay £100,000 in all')
  expect(ways(lost(true), { pays: 3_000_000 })).toEqual([])
  const broke = player({ comebacks: [{ kind: 'broke', points: 10 }] })
  expect(ways(broke).map(({ id, points }) => `${id} ${points}`)).toEqual(['freedom 10', 'broke 10'])
})

it('stops talking of points once the result is safe', () => {
  expect(ways(player(), {}, { encore: { rounds: 1 } })).toEqual([])
})

it('gives points for every step that a payday reaches', () => {
  expect([0, 179_999, 180_000, 500_000, 9_000_000].map((pays) => pointsForPay(race(), pays))).toEqual([0, 0, 5, 20, 45])
})

it('measures everybody against the flag, or against whoever has gone past it', () => {
  const now = (total: number, flag = 75) => table(player(), { kept: 10, reputation: 5, total }, { race: race({ flag }) })
  expect(alongTheCourse(now(30), 'me')).toEqual({ sure: 0.2, loose: 0.2 })
  expect(flagAt(now(30, 60))).toBe(0.8)
  expect(flagAt(now(150))).toBe(0.5)
  expect(alongTheCourse(now(-5), 'me').sure).toBe(0)
  expect(alongTheCourse(now(30), 'nobody')).toEqual({ sure: 0, loose: 0 })
})

it('says when the flag starts to walk, and that it has', () => {
  expect(flagWords(table(player()))).toContain('in round 16, the flag starts to walk')
  expect(flagWords(table(player(), {}, { race: race({ flag: 65 }) }))).toContain('began at 75, and has come to 65')
})

it('says how long is left at the pace of the table, once that is known', () => {
  expect(flagWords(table(player()))).not.toContain('pace')
  expect(flagWords(table(player(), {}, { race: race({ minutes: 42 }) }))).toContain('At the pace of this table there are about 40 minutes to go.')
})

it('shows how near somebody is to leaving The Grind, as no more than the points it would bring', () => {
  const half = (ring: Player['ring']) => table(player({ ring, finances: { passive: 500, income: 0, expenses: 1000, cashflow: 0 } }))
  expect(onTheWayOut(half('inner'), 'me')).toBeCloseTo(5 / 75)
  expect(onTheWayOut(half('outer'), 'me')).toBe(0)
  expect(onTheWayOut(half('inner'), 'nobody')).toBe(0)
})

it('lets everybody see a comeback that is still open', () => {
  const lost = (back: boolean) => stillOpen(player({ ring: 'outer', comebacks: [{ kind: 'case', points: 5, back }] }))
  expect(lost(false)).toEqual(['5 more points for coming back from losing in court.'])
  expect(lost(true)).toEqual([])
  expect(stillOpen(player())).toEqual(['What they own covers 0% of what they spend.'])
})

it('explains a second turn to whoever has it and to everybody else', () => {
  const again = (turnId: string, second = true) => secondTurn(table(player(), {}, { turnId, race: race({ second }) }), 'me')
  expect(again('me')).toMatchObject({ short: 'You go again: this is your second turn of the round.', why: expect.stringContaining('whoever is last in it has two turns') })
  expect(again('bea')?.short).toBe('Bea goes again, to catch up.')
  expect(again('me', false)).toBeNull()
  const five = Array.from({ length: 5 }, (_, i) => player({ id: `p${i}` }))
  expect(secondTurn(state(five, { turnId: 'p0', race: race({ second: true }) }), 'p0')?.why).toContain('the last two in it have two turns')
})
