import { expect, it } from 'vitest'
import { inOrder, onSeats, onTop, type SeatSlip, type Slip, slipsFor } from '.'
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

it('has a place for news of everything a player has', () => {
  expect(Object.keys(slipsFor(state([player()]), player(), null)).sort()).toEqual(['book', 'dream', 'flag', 'keys', 'passport', 'plate', 'post', 'seats', 'shares'])
})
