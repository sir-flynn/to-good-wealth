import { describe, expect, it } from 'vitest'
import { card, change, game, player } from '../../../audio/director/fixtures'
import type { Card, Craze, GameState, Player, Roll } from '../../../net/protocol'
import type { Celebration } from '../celebration'
import { occasionsIn } from './occasions'

type Kind = Celebration['kind']
const kinds = (before: GameState, after: GameState): Kind[] => occasionsIn(change(before, after)).found.map(({ celebration }) => celebration.kind)
const table = (me: Partial<Player>, more: Partial<GameState> = {}) => game({ phase: 'card', players: [player('me', me), player('bea')], ...more })
const roll = (patch: Partial<Roll>): Roll => ({ seq: 9, playerId: 'me', dice: [4], ring: 'inner', from: 6, to: 10, ...patch })
const stamps = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `${i}` }))
const outer = (ownerId?: string) => game().outer.map((space, i) => (i === 1 ? { ...space, ownerId } : space))

/** The same card before and after its player has said yes. */
const saidYes = (what: Partial<Card>, me: Partial<Player> = {}, more: Partial<GameState> = {}) =>
  kinds(table({}, { card: card(what) }), table(me, { card: card({ ...what, taken: true }), ...more }))

describe('what is celebrated', () => {
  it('leaves an ordinary step alone', () => {
    expect(kinds(game(), game())).toEqual([])
    expect(kinds(game(), table({ cash: 1 }))).toEqual([])
  })

  it('lights each payday space reached or passed, once the piece has arrived', () => {
    const { found, arriveAt } = occasionsIn(change(game(), table({ pos: 10 }, { lastRoll: roll({}) })))
    expect(found.map(({ celebration }) => celebration)).toEqual([{ kind: 'payday', spot: { ring: 'inner', pos: 8 }, mine: true }])
    expect(arriveAt).toBeGreaterThan(1150)
    expect(found[0].at).toBeGreaterThanOrEqual(arriveAt)
    expect(kinds(game(), table({ pos: 12 }, { lastRoll: roll({ from: 9, to: 12 }) }))).toEqual([])
  })

  it('has no coins for a payday that pays nothing', () => {
    const { finances } = player('me')
    expect(kinds(game(), table({ finances: { ...finances, cashflow: -50 } }, { lastRoll: roll({}) }))).toEqual([])
    expect(kinds(game(), table({}, { lastRoll: roll({ to: 8 }), card: card({ kind: 'payday', cashflow: -50 }) }))).toEqual([])
  })

  it('marks a new stamp', () => {
    expect(saidYes({ kind: 'splurge' }, { stamps: stamps(1) })).toEqual(['stamp'])
    expect(saidYes({ kind: 'splurge' })).toEqual([])
  })

  it.each(['property', 'business', 'shares'] as const)('lights the space for %s bought', (kind) => expect(saidYes({ kind })).toEqual(['deal']))

  it('leaves what has a building to the town it stands in, and nothing else', () => {
    const inTown = (patch: Parameters<typeof card>[0]) => occasionsIn(change(table({}, { card: card(patch) }), table({}, { card: card({ ...patch, taken: true }) })), (id) => id === 'me').found.map(({ celebration }) => celebration.kind)
    expect([inTown({ kind: 'property' }), inTown({ kind: 'business' }), inTown({ kind: 'company', effect: 'grow' })]).toEqual([[], [], []])
    expect([inTown({ kind: 'shares' }), inTown({ kind: 'venture' }), inTown({ kind: 'company', effect: 'float' })]).toEqual([['deal'], ['deal'], ['bell']])
  })

  it('lights the mark on a venture, and then its stamp', () => {
    const before = table({ ring: 'outer', pos: 1 }, { card: card({ kind: 'venture' }) })
    const after = table({ ring: 'outer', pos: 1, stamps: stamps(1) }, { card: card({ kind: 'venture', taken: true }), outer: outer('me') })
    const { found } = occasionsIn(change(before, after))
    expect(found.map(({ celebration }) => celebration)).toMatchObject([{ kind: 'deal', marked: true, spot: { ring: 'outer', pos: 1 } }, { kind: 'stamp' }])
    expect(found[1].at).toBeGreaterThan(found[0].at)
  })

  it('does not mistake a night in somebody else\'s hotel for a deal', () => {
    const paid = card({ kind: 'venture', taken: true, ownerId: 'bea' })
    expect(kinds(game(), table({ stamps: stamps(1) }, { card: paid }))).toEqual(['stamp'])
  })

  it('rings the bell instead of stamping when a company is floated, and lights growth as a deal', () => {
    expect(saidYes({ kind: 'company', effect: 'float' }, { stamps: stamps(1) })).toEqual(['bell'])
    expect(saidYes({ kind: 'company', effect: 'grow' })).toEqual(['deal'])
  })

  it('shudders at trouble', () => {
    const came = (what: Partial<Card>) => kinds(game(), table({}, { card: card(what) }))
    expect(came({ kind: 'bill', cost: 500 })).toEqual(['setback'])
    expect(came({ kind: 'bill', cost: 500, covered: 500 })).toEqual([])
    expect(came({ kind: 'redundancy' })).toEqual(['setback'])
    expect(came({ kind: 'company', effect: 'close', taken: true })).toEqual(['setback'])
    expect(came({ kind: 'company', effect: 'windfall', taken: true })).toEqual([])
  })

  it('shudders when a deal goes wrong, but not when a trap was avoided', () => {
    const reveal = (kind: 'scam' | 'paid' | 'flop') => ({ pays: 1, fee: 1, clues: [], reveal: { kind, title: '', body: '', back: 0, signs: [] } })
    const offer = table({}, { card: card({ kind: 'approach', approach: { pays: 1, fee: 1, clues: [] } }) })
    const told = (kind: 'scam' | 'paid' | 'flop', taken: boolean) => kinds(offer, table({}, { card: card({ kind: 'approach', approach: reveal(kind), taken }) }))
    expect(told('scam', true)).toEqual(['setback'])
    expect(told('flop', true)).toEqual(['setback'])
    expect(told('paid', true)).toEqual([])
    expect(told('scam', false)).toEqual([])
    const lost = card({ kind: 'property', haggle: { asked: 2, offered: 1, answer: 'gone', reply: '' } })
    expect(kinds(table({}, { card: card({ kind: 'property' }) }), table({}, { card: lost }))).toEqual(['setback'])
    expect(kinds(table({}, { card: lost }), table({}, { card: lost }))).toEqual([])
  })

  it('keeps the great moments to themselves', () => {
    const escaped = occasionsIn(change(game({ players: [player('me', { pos: 21 })] }), game({ players: [player('me', { ring: 'outer', stamps: stamps(1) })] })))
    expect(escaped.found.map(({ celebration }) => celebration)).toEqual([{ kind: 'escape', from: { ring: 'inner', pos: 21 }, colour: '#F4E9EF', mine: true }])
    const fame = { reputation: 50, style: 'builder' as const, name: '', about: '', why: '', since: 1, past: [] }
    expect(saidYes({ kind: 'dream' }, { fame, dreamTurn: 1 })).toEqual(['dream'])
    expect(kinds(table({ fame, dreamTurn: 1 }), table({ fame, dreamTurn: 1 }))).toEqual([])
    expect(kinds(table({}), table({ fame }))).toEqual([]) // only becoming known
  })

  const craze = (patch: Partial<Craze> = {}): Craze => ({ name: 'The Plain Bill', caption: '', minutes: 15, left: 3, past: [], ...patch })

  it('has flashbulbs when somebody becomes famous, and each time their time doubles', () => {
    expect(kinds(game(), table({ craze: craze() }))).toEqual(['flashes'])
    expect(kinds(table({ craze: craze() }), table({ craze: craze({ minutes: 30, left: 2 }) }))).toEqual(['flashes'])
    expect(kinds(table({ craze: craze() }), table({ craze: craze({ left: 2 }) }))).toEqual([])
    expect(kinds(table({ craze: craze({ left: 0 }) }), table({ craze: craze({ left: 0, ended: 'faded' }) }))).toEqual([])
  })

  it('shudders when a bad offer is signed, once', () => {
    const face = { step: 3 as const, how: '', ladder: [], answers: [] }
    const outcome = { chosen: 0, before: 30 as const, minutes: 30 as const, doubled: false, spoiled: true, text: '', why: '' }
    const asked = table({ craze: craze({ minutes: 30, left: 1 }) }, { card: card({ kind: 'craze', craze: face }) })
    const signed = table({ craze: craze({ minutes: 30, left: 0, spoiled: true }) }, { card: card({ kind: 'craze', taken: true, craze: { ...face, outcome } }) })
    expect(kinds(asked, signed)).toEqual(['setback'])
    expect(kinds(signed, { ...signed })).toEqual([])
  })

  it('has one celebration for a gift to everybody, in place of its stamp', () => {
    const famous = craze({ minutes: 120, left: 0 })
    expect(kinds(table({ craze: famous }), table({ craze: { ...famous, ended: 'given' }, stamps: stamps(1) }))).toEqual(['legacy'])
    expect(kinds(table({ craze: famous }), table({ craze: { ...famous, ended: 'kept' } }))).toEqual([])
  })

  it('has a speech for every gift in The Good Life, after the stamp when there is one', () => {
    const at = (me: Partial<Player>, taken = false) => table({ ring: 'outer', pos: 14, ...me }, { card: card({ kind: 'giving', cost: 100_000, taken }) })
    const { found } = occasionsIn(change(at({}), at({ stamps: stamps(1) }, true)))
    expect(found.map(({ celebration }) => celebration)).toEqual([
      { kind: 'stamp', spot: { ring: 'outer', pos: 14 }, mine: true },
      { kind: 'speech', spot: { ring: 'outer', pos: 14 }, colour: '#F4E9EF', phrases: 3, mine: true },
    ])
    expect(found[1].at).toBeGreaterThan(found[0].at)
    expect(kinds(at({ stamps: stamps(1) }), at({ stamps: stamps(1) }, true))).toEqual(['speech'])
    expect(kinds(at({ ring: 'inner' }), at({ ring: 'inner', stamps: stamps(1) }, true))).toEqual(['stamp'])
  })

  it('ends with one display, for whoever won', () => {
    const over = game({ phase: 'over', winnerId: 'bea' })
    expect(occasionsIn(change(game(), over)).found).toEqual([{ celebration: { kind: 'win', mine: false }, at: 0 }])
    expect(kinds(over, { ...over })).toEqual([])
    expect(kinds(over, game({ phase: 'lobby' }))).toEqual([])
  })

  it('waits for the finale, counts a shared win, and does not end twice', () => {
    const result = { winnerIds: ['bea', 'me'], scores: [], decided: 'shared' as const, loose: [], epilogues: [] }
    const over = game({ phase: 'over', winnerId: 'bea', result })
    const showing = { ...over, result: { ...result, watching: ['me', 'bea'] } }
    expect(kinds(game(), showing)).toEqual([])
    expect(occasionsIn(change(showing, over)).found).toEqual([{ celebration: { kind: 'win', mine: true }, at: 0 }])
    expect(kinds(game({ encore: { rounds: 4 } }), over)).toEqual([])
  })

  it('says nothing as a game starts', () => expect(kinds(game({ phase: 'lobby' }), table({ ring: 'outer', stamps: stamps(3) }))).toEqual([]))

  it('shows other players\' moments as theirs', () => {
    const theirs = game({ turnId: 'bea', players: [player('me'), player('bea', { stamps: stamps(1) })] })
    expect(occasionsIn(change(game({ turnId: 'bea' }), theirs)).found[0].celebration.mine).toBe(false)
  })
})
