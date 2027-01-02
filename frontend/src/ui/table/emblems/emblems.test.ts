import { expect, it } from 'vitest'
import { card } from '../../logic/testState'
import { emblemOf } from './names'

const place = { id: 'p', name: 'The Anchor', category: 'bar' } as never

it('goes by what is for sale, then by the place, then by whose problem it is, then by the kind of card', () => {
  expect(emblemOf(card({ kind: 'business', class: 'cafe', place }))).toBe('toast')
  expect(emblemOf(card({ kind: 'visit', place }))).toBe('glass')
  expect(emblemOf(card({ kind: 'problem', publicity: { answers: [], problem: { group: 'guests', name: 'Guests', size: 1, why: '' } } }))).toBe('suitcase')
  expect(emblemOf(card({ kind: 'bill' }))).toBe('bill')
})

it('falls back to the sign, for a class of company it has never heard of too', () => {
  expect(emblemOf(card({ kind: 'market' }))).toBe('sign')
  expect(emblemOf(card({ kind: 'market', class: 'constructor' }))).toBe('sign')
  expect(emblemOf(card({ kind: 'problem', publicity: { answers: [], problem: { group: 'world', name: '', size: 1, why: '' } } }))).toBe('sign')
})
