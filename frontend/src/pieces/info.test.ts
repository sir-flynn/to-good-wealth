import { expect, it } from 'vitest'
import types from '../../../backend/internal/game/types.go?raw'
import { PIECES } from '../net/protocol'
import { pieceInfo } from './info'

it('offers every piece the server knows, in the same order', () => {
  const listed = types.match(/Pieces = \[\]string\{([^}]*)\}/)?.[1].match(/[\w-]+/g)
  expect(listed).toEqual([...PIECES])
})

it('gives every piece a name of its own', () => {
  expect(new Set(PIECES.map(piece => pieceInfo[piece].name)).size).toBe(PIECES.length)
})

it('has the electric car take to the air, though it is kept with the others on the road', () => {
  expect(pieceInfo.voltaire).toMatchObject({ group: 'road', motion: 'fly' })
})

it('has the racing yacht glide over the water', () => {
  expect(pieceInfo.windhover).toMatchObject({ group: 'water', motion: 'glide' })
})
