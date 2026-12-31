import { expect, it } from 'vitest'
import type { Card, GameState, Gift, Ground, Player, Residency, Suit } from '../../net/protocol'
import { isCrowded, isWeighing, openDecisions } from './decisions'
import { card, player, state } from './testState'

const quote = { plan: 'p', name: '', about: '', print: '', for: '', premium: 45, months: 6, excess: 0, limit: 600, loss: 700, typical: 300, claims: 5, customers: 10 }
const stay = (months: Residency['months']): Residency => ({
  place: { id: 'inn', name: 'The Inn', category: 'hotel', lat: 0, lng: 0 }, nightly: 100, nights: 4, cost: 400, longest: 6, months, spent: 400, brought: 0,
})
const everything: Partial<Player> = {
  partner: { name: 'Sam', job: 'vet', status: 'seeing', since: 1, clues: [], wedding: 1000 },
  residency: stay([{ text: 'Lovely towels.' }]),
  insurance: { quote, policies: [], past: [] },
  loans: [{ id: 'home', name: 'Mortgage', balance: 88_000, payment: 440 }],
}
const rates = { base: 40, fix: 45, offer: true, decisionIn: 1, dealsIn: 12, forecast: null, last: null }
const open = (patch: Partial<Player>) => openDecisions(state([], { rates }), player(patch))

it('puts whatever will not wait first', () => {
  expect(open(everything)).toEqual(['cover', 'rate', 'stay', 'partner'])
})

it('is crowded only on the turn of somebody with more than one', () => {
  const now = state([], { rates, phase: 'roll' })
  expect(isCrowded(now, player(everything))).toBe(true)
  expect(isCrowded({ ...now, turnId: 'bea' }, player(everything))).toBe(false)
  expect(isCrowded(now, player({ insurance: everything.insurance }))).toBe(false)
})

it('leaves out what is not open yet, or is settled', () => {
  expect(open({})).toEqual([])
  expect(open({ residency: stay([]) })).toEqual([])
  expect(open({ partner: { ...everything.partner!, status: 'married' } })).toEqual([])
})

it('asks about one thing from the others at a time, and a case comes first', () => {
  const suit: Suit = {
    id: 's1', kind: 'stay', fromId: 'bea', toId: player().id, what: '', harm: 1, fee: 1, seen: '', settle: 1, sorry: 1, costs: 1, lose: 1, phase: 'served',
  }
  const gift: Gift = { id: 'g1', fromId: 'bea', kind: 'garden', note: '' }
  const ground: Ground = { id: 'g2', kind: 'works', byId: 'bea', what: '', harm: 1, left: 2, seen: '', fee: 1, win: 1, lose: 1 }
  const asked = (suits: Suit[], patch: Partial<Player>) => openDecisions(state([], { suits }), player(patch))
  expect(asked([suit], { gifts: [gift], grounds: [ground] })).toEqual(['suit'])
  expect(asked([{ ...suit, phase: 'over' }], { gifts: [gift], grounds: [ground] })).toEqual(['gift'])
  expect(asked([{ ...suit, toId: 'bea' }], { gifts: [{ ...gift, answered: 'kept' }], grounds: [ground] })).toEqual(['grounds'])
})

it('makes room for figures while this player weighs them, and not once they have answered or while somebody else does', () => {
  const me = player()
  const weighing = (patch: Partial<Card>, at: Partial<GameState> = {}) => isWeighing(state([me], { phase: 'card', turnId: me.id, waiting: [me.id], card: card(patch), ...at }), me)
  for (const kind of ['property', 'business', 'shares', 'company'] as const) expect(weighing({ kind })).toBe(true)
  expect(weighing({ kind: 'payday' })).toBe(false)
  expect(weighing({ kind: 'shares', taken: true })).toBe(false)
  expect(weighing({ kind: 'shares' }, { waiting: [] })).toBe(false)
  expect(weighing({ kind: 'shares' }, { turnId: 'bea' })).toBe(false)
})
