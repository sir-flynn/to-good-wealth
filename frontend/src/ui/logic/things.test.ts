import { expect, it } from 'vitest'
import type { CardKind, Ring } from '../../net/protocol'
import { card, player, state } from './testState'
import { lyingFor, thingsOf, touchedBy } from './things'

const inner = player()
const outer = player({ ring: 'outer' })
const table = state([inner])
const touched = (patch: Parameters<typeof card>[0], ring: Ring = 'inner') => touchedBy(card(patch), table, { ring })

it('keeps the things in their order, with the dream last in The Grind and the keys inside the book after it', () => {
  expect(thingsOf(inner)).toEqual(['book', 'keys', 'passport', 'shares', 'dream'])
  expect(thingsOf(outer)).toEqual(['dream', 'book', 'passport', 'shares', 'plate'])
})

it('says which thing a card is about', () => {
  expect(touched({ kind: 'business' })).toBe('keys')
  expect(touched({ kind: 'shares' })).toBe('shares')
  expect(touched({ kind: 'market' })).toBe('keys')
  expect(touched({ kind: 'splurge' })).toBe('passport')
  expect(touched({ kind: 'bill' })).toBe('book')
  expect(touched({ kind: 'tax', from: 'ministry' })).toBe('book')
  expect(touched({ kind: 'dream' }, 'outer')).toBe('dream')
  expect(touched({ kind: 'problem', publicity: { answers: [] } }, 'outer')).toBe('plate')
  expect(touched({ kind: 'letter', publicity: { answers: [] } }, 'outer')).toBe('plate')
  expect(touched({ kind: 'repair', repair: { answers: [], costs: [] } })).toBe('keys')
  expect(touched({ kind: 'favour', favour: { answers: [], costs: [] } }, 'outer')).toBe('dream')
})

it('never names a thing that the player does not have', () => {
  const kinds: CardKind[] = ['property', 'business', 'shares', 'market', 'splurge', 'bill', 'giving', 'baby', 'redundancy', 'company', 'payday', 'venture', 'visit', 'dream', 'approach', 'residency', 'meeting', 'publicity', 'letter', 'problem', 'craze', 'tax', 'hobby', 'favour', 'row', 'repair', 'casino', 'car', 'last', 'backing', 'caller']
  for (const ring of ['inner', 'outer'] as const) for (const kind of kinds) expect(thingsOf({ ring }), `${kind}, ${ring}`).toContain(touched({ kind }, ring))
})

it('leaves the book and what the card is about up, and slides the rest down', () => {
  expect(lyingFor(inner, null).every(({ lies }) => lies === 'up')).toBe(true)
  expect(lyingFor(inner, 'keys').filter(({ lies }) => lies === 'up').map(({ name }) => name)).toEqual(['book', 'keys'])
  expect(lyingFor(outer, 'book').filter(({ lies }) => lies === 'up').map(({ name }) => name)).toEqual(['book'])
  expect(lyingFor(outer, 'plate').map(({ name }) => name)).toEqual(thingsOf(outer))
})
