import { expect, test } from 'vitest'
import { cardMoves } from './cardMoves'
import { card, holding, player, stamps, state } from './testState'

const me = player()

test('a player who has answered, or was never asked, has nothing to press', () => {
  expect(cardMoves(card({ kind: 'visit' }), state([me], { waiting: [] }), me)).toEqual({ accept: null, sells: [], finish: null })
})

test('only the current player may accept, and only once', () => {
  const offer = card({ kind: 'splurge', cost: 100 })
  expect(cardMoves(offer, state([me]), me)).toMatchObject({ accept: 'offer', finish: 'Stay in' })
  expect(cardMoves(offer, state([me], { turnId: 'other' }), me).accept).toBeNull()
  expect(cardMoves({ ...offer, taken: true }, state([me]), me)).toMatchObject({ accept: null, finish: 'Continue' })
})

test('compulsory cards can only be acknowledged', () => {
  expect(cardMoves(card({ kind: 'bill', cost: 90 }), state([me]), me)).toMatchObject({ accept: null, finish: 'Continue' })
  const stay = card({ kind: 'venture', ownerId: 'other', taken: true, cost: 9000 })
  expect(cardMoves(stay, state([me]), me)).toMatchObject({ accept: null, finish: 'Continue' })
})

test('holders may sell on somebody else\'s turn', () => {
  const holder = player({ holdings: [holding()] })
  const moves = cardMoves(card({ kind: 'market', class: 'flat', mult: 120 }), state([holder], { turnId: 'other' }), holder)
  expect(moves).toMatchObject({ accept: null, finish: 'Keep it' })
  expect(moves.sells).toHaveLength(1)
})

test('shares just bought are not offered back for sale, but a holder who has not bought may sell', () => {
  const holder = player({ holdings: [holding({ kind: 'shares', class: 'CRMP' })] })
  const shares = card({ kind: 'shares', class: 'CRMP', price: 4 })
  expect(cardMoves({ ...shares, taken: true }, state([holder]), holder)).toEqual({ accept: null, sells: [], finish: 'Continue' })
  expect(cardMoves(shares, state([holder]), holder).sells).toHaveLength(1)
  expect(cardMoves({ ...shares, taken: true }, state([holder], { turnId: 'other' }), holder).sells).toHaveLength(1)
})

test('a dream is on offer on its own space, whether or not they can afford it', () => {
  const rich = player({ ring: 'outer', pos: 4, cash: 7_000_000, stamps: stamps(8) })
  const accepts = (patch: Partial<typeof rich>) => {
    const p = { ...rich, ...patch }
    return cardMoves(card({ kind: 'dream', cost: 7_000_000 }), state([p]), p).accept
  }
  expect(accepts({})).toBe('dream')
  expect(accepts({ pos: 12 })).toBeNull()
  expect(accepts({ cash: 6_999_999 })).toBe('dream')
  expect(accepts({ stamps: stamps(7) })).toBe('dream')
})
