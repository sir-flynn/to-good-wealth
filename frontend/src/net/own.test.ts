import { expect, test } from 'vitest'
import { card, holding, player, state } from '../ui/logic/testState'
import { putTogether } from './own'
import type { Seen, SharedState, Suit, World } from './protocol'

/** Somebody as the server tells the others of them, which is less than the types of a whole player ask for. */
const seen = (id: string): Seen => ({
  id, name: id, colour: '#F4E9EF', piece: 'roadster', bot: false, connected: true, dreamId: 'starbonne', ring: 'outer', pos: 3, cash: 400, children: 1, stamps: [], skipTurns: 0, boostTurns: 0, outerIncome: 0,
  escapedTurn: 2, finances: { passive: 10, expenses: 20, cashflow: 30 }, holdings: [{ id: 'h', kind: 'property', class: 'flat', name: 'Flat', cashflow: 5, plot: 0, works: { level: 1 } }],
  fame: { reputation: 50, style: 'builder', name: 'The builder', why: 'You build.' }, gifts: [{ id: 'g', fromId: 'me', kind: 'seat' }],
})
const shared = (patch: Partial<SharedState> = {}): SharedState => ({ ...state([]), players: [seen('me'), seen('rafe')], log: [{ seq: 1, text: 'One.' }, { seq: 3, text: 'A letter came.' }], ...patch })

test('this player is whole, and somebody else has nothing in place of what nobody is told', () => {
  const me = player({ id: 'me', loans: [{ id: 'bank', name: 'Bank', balance: 1000, payment: 100 }], holdings: [holding()] })
  const { state: { players }, mine } = putTogether(shared(), { player: me, letters: 2 })
  expect(players[0]).toBe(me)
  expect(players[1]).toMatchObject({ id: 'rafe', cash: 400, loans: [], salary: 0, finances: { passive: 10, income: 0 }, fame: { reputation: 50, past: [] }, gifts: [{ note: '' }] })
  expect(players[1].holdings[0]).toMatchObject({ name: 'Flat', price: 0, works: { level: 1, left: 0 } })
  expect(mine).toEqual({ letters: 2 })
})

test('their own letter takes the place of the blank one, but never that of another card', () => {
  const blank = card({ id: '7', kind: 'tax', from: 'ministry' })
  const letter = { ...blank, title: 'Your return is due' }
  expect(putTogether(shared({ card: blank }), { card: letter }).state.card).toBe(letter)
  expect(putTogether(shared({ card: { ...blank, id: '8' } }), { card: letter }).state.card?.title).toBe('')
  expect(putTogether(shared({ card: blank })).state.card).toBe(blank)
})

test('the log has their own words where the others read something else, or nothing', () => {
  const { log } = putTogether(shared(), { log: [{ seq: 2, text: 'It took £50 off.' }, { seq: 3, text: 'You paid £777.' }] }).state
  expect(log.map(({ text }) => text)).toEqual(['One.', 'It took £50 off.', 'You paid £777.'])
})

test('a line that nobody else gets goes after the one it came after', () => {
  const { log } = putTogether(shared(), { log: [{ seq: 1, part: 2, text: 'And then it was late.' }, { seq: 1, part: 1, text: 'You borrowed £50.' }] }).state
  expect(log.map(({ text }) => text)).toEqual(['One.', 'You borrowed £50.', 'And then it was late.', 'A letter came.'])
  expect(new Set(log.map(({ seq }) => seq)).size).toBe(4)
})

test('what a roll did to this player, a case against them and why the world went easy on them are theirs in full', () => {
  const lastRoll = { seq: 4, playerId: 'me', dice: [2], ring: 'inner' as const, from: 0, to: 2 }
  const suit = { id: 's', lose: 900 } as unknown as Suit
  const world = { lines: [{ playerId: 'rafe', cost: 5, why: '' }, { playerId: 'me', cost: 5, why: '' }] } as unknown as World
  const all = shared({ lastRoll, suits: [{ ...suit, id: 'r' }, suit], world })
  const own = { player: player(), roll: { ...lastRoll, borrowed: 3000 }, suits: [{ ...suit, lose: 450 }], ready: 'you once fixed your rate' }
  const { state: mine, mine: rest } = putTogether(all, own)
  expect(mine.lastRoll?.borrowed).toBe(3000)
  expect(mine.suits?.map(({ lose }) => lose)).toEqual([900, 450])
  expect(mine.world?.lines.map(({ ready }) => ready)).toEqual([undefined, 'you once fixed your rate'])
  expect(rest).toBeNull()
  expect(putTogether({ ...all, lastRoll: { ...lastRoll, seq: 5 } }, own).state.lastRoll?.borrowed).toBeUndefined() // of another roll
  const again = putTogether(mine, { player: player() }).state // as the tools do, which put one together and pass it on
  expect([again.lastRoll?.borrowed, again.suits?.[1].lose]).toEqual([3000, 450])
})

test('a page with nothing of its own says so', () => expect(putTogether(shared(), { player: player() }).mine).toBeNull())
