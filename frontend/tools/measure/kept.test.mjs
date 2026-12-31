import { expect, it } from 'vitest'
import { watchKept } from './kept.mjs'

const told = (places, many) => {
  const watch = watchKept(places)
  return many.map((textures) => watch.after({ textures, buffers: 9 }))
}

it('finds what is left after each trip to one place, once everything has been drawn', () => {
  expect(told(['a'], [5, 7, 7, 7])).toEqual(['', '', '', ''])
  expect(told(['a'], [5, 7, 7, 8])).toEqual(['', '', '', '8 textures after a, and not 7'])
})

it('finds it among several places too, each by its own', () => {
  expect(told(['a', 'b'], [5, 30, 7, 31, 7, 31]).join('')).toBe('')
  expect(told(['a', 'b'], [5, 30, 7, 31, 8, 32])).toEqual(['', '', '', '', '8 textures after a, and not 7', '32 textures after b, and not 31'])
})

it('says how many trips it takes to compare anything', () => {
  expect([watchKept(['a']).least, watchKept(['a', 'b', 'c']).least]).toEqual([3, 7])
})
