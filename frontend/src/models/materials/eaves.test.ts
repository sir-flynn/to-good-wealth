import { DataUtils } from 'three'
import { expect, it } from 'vitest'
import type { Shelter } from '../sculpt/shelter'
import { eavesOf } from './eaves'

const SIZE = 20

/** Ground one unit across with something standing on it, given as a height for each cell. */
function seenFromAbove(topAt: (column: number, row: number) => number, pool = 0): Shelter {
  const values = Uint16Array.from({ length: SIZE * SIZE * 2 }, (_, i) =>
    i % 2 ? 0 : DataUtils.toHalfFloat(topAt((i / 2) % SIZE, Math.floor(i / 2 / SIZE))))
  return { values, crowns: new Uint8Array(SIZE * SIZE), pools: new Uint8Array(SIZE * SIZE).fill(pool), columns: SIZE, rows: SIZE, span: [0, 0, 1, 1] }
}

const isRoof = (column: number, row: number) => column >= 5 && column < 15 && row >= 5 && row < 15

it('drips from the edges of a roof down to what is below them', () => {
  const { spots, falls } = eavesOf(seenFromAbove((column, row) => (isRoof(column, row) ? 0.5 : 0.05)))
  expect(falls.length).toBeGreaterThan(0)
  expect(spots).toHaveLength(falls.length * 4)
  falls.forEach((fall, i) => {
    expect(fall).toBeCloseTo(0.45, 2)
    const [x, y, z] = spots.subarray(i * 4)
    expect(y).toBeCloseTo(0.5, 2)
    expect(x > 0.32 && x < 0.68 && z > 0.32 && z < 0.68).toBe(false)
  })
})

it.each([
  ['flat ground', () => 0],
  ['a pole', (column: number, row: number) => (column === 9 && row === 9 ? 1 : 0)],
])('leaves %s without drips', (_, topAt) => {
  expect(eavesOf(seenFromAbove(topAt)).falls).toHaveLength(0)
})

it('has none along a block of the sea', () => {
  expect(eavesOf(seenFromAbove((column, row) => (isRoof(column, row) ? 0.5 : 0.05), 1)).falls).toHaveLength(0)
})

it('has none for a model nobody has looked at from above', () => {
  expect(eavesOf(undefined).falls).toHaveLength(0)
})
