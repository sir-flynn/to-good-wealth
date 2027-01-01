import { expect, test } from 'vitest'
import { card, holding, player, state } from '../ui/logic/testState'
import { putTogether } from './own'
import type { Seen, SharedState } from './protocol'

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

test('a page with nothing of its own says so', () => expect(putTogether(shared(), { player: player() }).mine).toBeNull())
