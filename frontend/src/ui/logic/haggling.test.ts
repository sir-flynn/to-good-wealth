import { expect, test } from 'vitest'
import type { Card, Haggle } from '../../net/protocol'
import { announcement } from './announcement'
import { cardMoves } from './cardMoves'
import { choices, depositAt, outcome, sellerHindsight, stillOpen } from './haggling'
import { card, player, state } from './testState'

const flat = (patch: Partial<Card> = {}) =>
  card({ kind: 'property', class: 'flat', title: 'Flat', price: 60_000, worth: 60_000, cost: 6000, mortgage: 54_000, offers: [57_000, 54_000, 51_000], ...patch })
const after = (answer: Haggle['answer'], patch: Partial<Card> = {}) =>
  flat({ offers: undefined, haggle: { asked: 60_000, offered: 54_000, answer, reply: 'A nod.' }, ...patch })

test('each offer says how far below the asking price it is, and what it leaves to pay today', () => {
  expect(choices(flat())[1]).toEqual({ price: 54_000, note: '10% less, £3,000 to pay now' })
  expect(choices(flat({ worth: 40_000, offers: [54_000, 40_000] }))[1].note).toBe('what similar ones sell for, £3,000 to pay now')
  expect(depositAt(flat({ price: 14_000, cost: 1500 }), 13_300)).toBe(800) // all of the discount
  expect(depositAt(flat({ price: 14_000, cost: 1500 }), 12_600)).toBe(750) // no lower than half
  expect(depositAt(flat({ price: 14_000, cost: 1530 }), 12_600)).toBe(760) // in tens, as the server rounds it
  expect(depositAt(flat({ price: 9000, cost: 20_000 }), 8100)).toBe(8100) // never more than the price
  expect(choices(flat({ offers: undefined }))).toEqual([])
})

test('says where the price stands after an offer', () => {
  expect(outcome(flat())).toBeNull()
  expect(outcome(after('yes', { price: 54_000 }))).toBe('Offer accepted: £54,000, down from £60,000.')
  expect(outcome(after('meet', { price: 57_000 }))).toMatch(/will take £57,000/)
  expect(outcome(after('firm'))).toMatch(/still £60,000/)
})

test('says that a price agreed is not a deal done, until it is', () => {
  expect(stillOpen(after('yes'))).toBe('Buy it at that price, or leave it.')
  expect(stillOpen(after('yes', { taken: true }))).toBeNull()
  expect(stillOpen(after('gone'))).toBeNull()
})

test('hindsight waits until the deal is settled, then says what the choice was worth', () => {
  expect(sellerHindsight(after('yes', { price: 54_000 }))).toBeNull()
  expect(sellerHindsight(after('yes', { price: 54_000, taken: true, floor: 52_000 }))).toMatch(/^You left £2,000 on the table/)
  expect(sellerHindsight(after('yes', { price: 54_000, taken: true, floor: 54_000 }))).toMatch(/^You left nothing/)
  expect(sellerHindsight(flat({ taken: true, floor: 52_000 }))).toMatch(/^You did not haggle.* £8,000 less/)
  expect(sellerHindsight(flat({ taken: true, floor: 60_000 }))).toMatch(/^You paid the right price/)
  expect(sellerHindsight(after('gone', { floor: 57_000 }))).toMatch(/£57,000, £3,000 more than you offered/)
  expect(sellerHindsight(after('gone', { floor: 60_000 }))).toMatch(/not have taken a pound less/)
})

test('a deal lost to somebody else can only be left behind', () => {
  const me = player()
  expect(cardMoves(after('gone'), state([me]), me)).toMatchObject({ accept: null, finish: 'Carry on' })
  expect(cardMoves(after('firm'), state([me]), me)).toMatchObject({ accept: 'offer', finish: 'Leave it' })
})

test('reads the answer out to the player who asked', () => {
  const me = player()
  expect(announcement(state([me], { card: after('firm') }), 'me')).toBe('A nod. The offer was £54,000. The price is still £60,000. It costs £6,000 and you are £3,000 short. Waiting for you.')
})
