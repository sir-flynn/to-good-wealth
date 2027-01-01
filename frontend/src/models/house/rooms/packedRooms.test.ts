import type { BufferGeometry } from 'three'
import { expect, it } from 'vitest'
import { buffersOf } from '../../dreams/load/packed'
import { buildRooms } from './build'
import { packRooms, unpackRooms } from './packedRooms'

const PARTS = ['inside', 'outside', 'glass'] as const
const rooms = buildRooms('plain', 'rooms')
const plain = (geometry: BufferGeometry | null) => ({
  index: geometry!.index!.array.slice(),
  attributes: Object.entries(geometry!.attributes).map(([name, { array, itemSize, normalized }]) => ({ name, values: array.slice(), itemSize, normalized })),
})

it('hands the rooms over whole, with how their numbers are to be read', () => {
  const made = PARTS.map((part) => plain(rooms[part]))
  const sent = packRooms(rooms)
  const copy = unpackRooms(structuredClone(sent, { transfer: buffersOf(sent.inside, sent.outside, sent.glass) }))
  expect(PARTS.map((part) => plain(copy[part]))).toEqual(made)
  expect(copy.inside!.attributes.light.normalized).toBe(true) // or its light would be 255 times too strong
})
