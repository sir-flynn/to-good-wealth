import { expect, it } from 'vitest'
import type { Card, GameState } from '../../net/protocol'
import { card, player, state } from '../logic/testState'
import { publicPlayer } from '../table/public'
import { watchedCard } from './watched'

const bea = player({ id: 'bea', name: 'Bea' })
const told = (shown: Partial<Card>, patch: Partial<GameState> = {}) => watchedCard(card(shown), publicPlayer(bea), state([player(), bea], { turnId: 'bea', ...patch }))

it('says what a deal takes, what was offered, and what came of it', () => {
  const deal = { kind: 'business' as const, title: 'A cafe', cost: 22_000, price: 120_000 }
  expect(told(deal)).toEqual({ title: 'A cafe', words: 'Bea is looking at a deal.', figure: { value: '£22,000', what: 'to pay now' }, came: undefined })
  expect(told({ ...deal, haggle: { asked: 120_000, offered: 108_000, answer: 'firm', reply: '' } }).came).toBe('The offer was £108,000. The price is still £120,000.')
  expect(told({ ...deal, haggle: { asked: 120_000, offered: 65_000, answer: 'gone', reply: '' } }).came).toBe('Somebody else got it.')
  expect(told({ ...deal, taken: true }).came).toBe('Bea bought it.')
})

it('has one line for a letter from the Ministry, whoever it is really from', () => {
  const real = told({ kind: 'tax', from: 'ministry', title: 'Your return is due', body: 'Pay.', cost: 152 })
  expect(told({ kind: 'sealed', from: 'ministry', title: '' })).toEqual(real)
  expect(real).toEqual({ title: 'A letter', words: 'A letter from the Ministry of Brown Envelopes came for Bea.', sealed: true })
  expect(told({ kind: 'approach', from: 'ministry', title: 'Your return is dew', cost: 90 })).toEqual(real)
})

it('does not even name what is between somebody and a man with a price for an honour, or their VAT', () => {
  for (const shown of [{ kind: 'caller' }, { kind: 'tax', vat: 'early' }, { kind: 'repair', vat: 'squeeze' }, { kind: 'sealed' }] as const) expect(JSON.stringify(told({ ...shown, title: 'A pleasant man to see you', cost: 5000 }))).not.toMatch(/pleasant|5,000/)
})

it('has the table see whether somebody said yes to an adviser, and neither his words nor his price', () => {
  const advice = { kind: 'tax' as const, title: 'A clever arrangement', body: 'It is approved.', cost: 5000, tax: { answers: ['Send it round', 'No'], costs: [5000, 0], outcome: { chosen: 0, result: 'joined' as const, text: 'A van comes.' } } }
  expect(told(advice)).toMatchObject({ title: 'A clever arrangement', came: 'Bea chose: send it round.' })
  expect(JSON.stringify(told(advice))).not.toMatch(/approved|5,000|van/)
})

it('speaks of whoever it came to, and quotes what was said to them', () => {
  const problem = { group: 'guests' as const, name: 'Guests', size: 1, why: 'you own 2 hotels' }
  const asked = told({ kind: 'problem', title: 'Your face is on a leaflet', publicity: { answers: ['Say sorry'], problem } })
  expect(asked).toMatchObject({ title: '“Your face is on a leaflet”', words: 'It came to Bea because they own 2 hotels.' })
  const outcome = { chosen: 0, change: -3, reputation: 40, text: 'You heard.', notes: [], lesson: '' }
  expect(told({ kind: 'publicity', publicity: { answers: ['Say sorry'], outcome } }).came).toBe('Bea chose: say sorry. Reputation -3.')
  expect(told({ kind: 'publicity', publicity: { answers: ['Say sorry'], outcome: { ...outcome, chosen: -1, change: 0 } } }).came).toBe('Bea said nothing.')
})

it('tells of a bill that left somebody with nothing, and only of their own roll', () => {
  const lastRoll = { seq: 1, playerId: 'bea', dice: [1], ring: 'inner', from: 0, to: 1, freshStart: {} } as unknown as GameState['lastRoll']
  expect(told({ kind: 'bill', title: 'A boiler', cost: 900 }, { lastRoll }).came).toContain('fresh start')
  expect(told({ kind: 'bill', title: 'A boiler', cost: 900 }, { lastRoll: { ...lastRoll!, playerId: 'me' } }).came).toBeUndefined()
})

it('copes with an owner of a stake who has left', () => {
  expect(told({ kind: 'venture', title: 'A hotel', ownerId: 'gone', cost: 300 }).words).toBe('Bea has just landed here.')
})
