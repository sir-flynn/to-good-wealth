import { expect, it } from 'vitest'
import { hollowsAt } from './hollows'

const SIZE = 128
const hollows = hollowsAt(SIZE)

it('stays within 0 and 1, with high ground and low', () => {
  expect(Math.min(...hollows)).toBeGreaterThanOrEqual(0)
  expect(Math.max(...hollows)).toBeLessThanOrEqual(1)
  expect(Math.max(...hollows) - Math.min(...hollows)).toBeGreaterThan(0.5)
})

it('meets itself at its edges, so no seam shows where it starts again', () => {
  const widest = (column: number, next: number) =>
    Math.max(...Array.from({ length: SIZE }, (_, row) => Math.abs(hollows[row * SIZE + column] - hollows[row * SIZE + next])))
  const inside = Math.max(...Array.from({ length: SIZE - 1 }, (_, column) => widest(column, column + 1)))
  expect(widest(SIZE - 1, 0)).toBeLessThanOrEqual(inside)
})
