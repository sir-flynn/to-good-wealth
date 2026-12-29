import { expect, it } from 'vitest'
import { happenedSince, newestOf } from './happenings'
import type { Happening } from './protocol'

const list = (...seqs: number[]): Happening[] => seqs.map((seq) => ({ seq, kind: 'grown', playerId: 'p1', shot: 1 }))
const numbers = (happenings: Happening[]) => happenings.map(({ seq }) => seq)

it('starts from the newest, and then tells each thing once', () => {
  expect(happenedSince(null, list(4, 5, 6))).toEqual([])
  expect(newestOf(list(4, 5, 6))).toBe(6)
  expect(numbers(happenedSince(6, list(5, 6, 7, 8)))).toEqual([7, 8])
  expect(happenedSince(8, list(7, 8))).toEqual([])
})

it('goes on counting through a rematch, which empties the list', () => {
  expect(newestOf([], 8)).toBe(8)
  expect(numbers(happenedSince(8, list(9)))).toEqual([9])
  expect(newestOf()).toBe(0)
  expect(happenedSince(3)).toEqual([])
})
