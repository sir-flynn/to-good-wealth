import { expect, it } from 'vitest'
import { filedUnder, inOrder, newsCount, onSeats, onTop, type SeatSlip, type Slip, slipsFor } from '.'
import { player, state } from '../testState'

const slip = (key: string, rank: Slip['rank']): Slip => ({ key, rank, words: key, laptop: key, phone: key, until: 'roll' })
const seat = (key: string, turn: number): SeatSlip => ({ ...slip(key, 'brought'), playerId: key, turn })

it('puts what the roll takes away first, then what is due, what it cost, what it brought, and advice last', () => {
  const slips = [slip('repay', 'advice'), slip('payday', 'brought'), slip('story', 'cost'), slip('tax', 'due'), slip('cover', 'roll')]
  expect(inOrder(slips).map(({ key }) => key)).toEqual(['cover', 'tax', 'story', 'payday', 'repay'])
})

it('keeps the order things were told in where they matter alike', () => {
  expect(inOrder([slip('a', 'cost'), slip('b', 'due'), slip('c', 'cost'), slip('d', 'due')]).map(({ key }) => key)).toEqual(['b', 'd', 'a', 'c'])
})

it('shows one on a thing, and says how many more there are', () => {
  expect(onTop([])).toBeNull()
  expect(onTop([slip('a', 'cost')])).toEqual({ slip: slip('a', 'cost'), more: null })
  expect(onTop([slip('a', 'cost'), slip('b', 'brought'), slip('c', 'roll')])).toEqual({ slip: slip('c', 'roll'), more: 'and 2 more' })
})

it('shows the newest two on place cards, wherever they sit', () => {
  expect(onSeats([seat('a', 4), seat('b', 9), seat('c', 2), seat('d', 9)]).map(({ key }) => key)).toEqual(['d', 'b'])
})

it('files every slip but those of the dream, which stay until it is bought', () => {
  expect((['book', 'keys', 'passport', 'shares', 'plate', 'post', 'flag', 'seats', 'dream'] as const).map(filedUnder)).toEqual(['cash', 'cash', 'passport', 'shares', 'name', 'letters', 'log', 'log', null])
})

it('counts the things that have news, and not the news', () => {
  const none = slipsFor(state([player()]), player(), null)
  expect(newsCount(none)).toBeNull()
  expect(newsCount({ ...none, book: [slip('a', 'cost'), slip('b', 'cost')], seats: [seat('c', 1)] })).toBe('1 thing is new')
  expect(newsCount({ ...none, book: [slip('a', 'cost')], post: [slip('b', 'due')] })).toBe('2 things are new')
})

it('has a place for news of everything a player has', () => {
  expect(Object.keys(slipsFor(state([player()]), player(), null)).sort()).toEqual(['book', 'dream', 'flag', 'keys', 'passport', 'plate', 'post', 'seats', 'shares'])
})
