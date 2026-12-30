import { expect, it } from 'vitest'
import { dreamAhead, dreamReady, dreamSpace, stampCount, stampWords } from './dreamRoute'
import { barOf } from './progress'
import { player, stamps, state } from './testState'

const out = (count: number, cash = 7_000_000, pos = 0) => player({ ring: 'outer', stamps: stamps(count), cash, pos })
const table = state([])

it('is ready only with both the money and the stamps, in The Good Life, and until it is bought', () => {
  expect(dreamReady(table, out(8))).toBe(true)
  expect(dreamReady(table, out(7))).toBe(false)
  expect(dreamReady(table, out(8, 6_999_999))).toBe(false)
  expect(dreamReady(table, { ...out(8), ring: 'inner' })).toBe(false)
  expect(dreamReady(table, { ...out(8), dreamTurn: 1 })).toBe(false)
  expect(dreamReady(table, { ...out(8), fame: { reputation: 40 } as never })).toBe(true) // known, and still saving
})

it('counts the way to the dream, which is always still ahead', () => {
  expect(dreamSpace(table, out(8))).toBe(4)
  expect(dreamAhead(table, out(8, 0, 0))).toBe('4 spaces ahead')
  expect(dreamAhead(table, out(8, 0, 3))).toBe('1 space ahead')
  expect(dreamAhead(table, out(8, 0, 6))).toBe('30 spaces ahead')
  expect(dreamAhead(table, out(8, 0, 4))).toBe('32 spaces ahead')
})

it('counts stamps against what the dream needs', () => {
  expect(stampCount(table, out(5))).toBe('5 of 8')
  expect(stampWords(table, out(5))).toBe('5 of 8 stamps')
  expect(stampCount(table, out(10))).toBe('10')
  expect(stampWords(table, out(10))).toBe('10 stamps, 8 needed')
  expect(stampCount(table, player({ stamps: stamps(5) }))).toBe('5')
})

it('turns the bar to the stamps once the money is there', () => {
  expect(barOf(table, out(4, 3_500_000))).toEqual({ value: 0.5, label: '50% of dream' })
  expect(barOf(table, out(6))).toEqual({ value: 0.75, label: 'Stamps' })
  expect(barOf(table, out(8))).toBeNull()
})
