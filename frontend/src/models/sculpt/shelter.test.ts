import { DataUtils } from 'three'
import { expect, it, vi } from 'vitest'
import { box } from './box'
import { finish, PATTERN } from './finish'
import { Sculptor } from './Sculptor'
import { castShelter, castShelterSlowly } from './shelter'

const stone = finish('#8f7a93', 0.75)
const leaf = finish('#6a785f', 0.9)
const water = finish('#4d4c80', 0.1, { pattern: PATTERN.water })

/** A two by two terrace with a roof over its left half and a tree over its right. */
function solidGarden() {
  const s = new Sculptor()
  box(s, [-1, 1], [0, 0.1], [-1, 1], stone)
  box(s, [-1, 0], [0.8, 0.9], [-1, 1], stone)
  box(s, [0.4, 0.9], [0.6, 0.7], [-0.5, 0.5], leaf)
  return s.build()
}
const garden = () => castShelter(solidGarden(), null)

function look(x: number, z: number) {
  const { values, columns, rows, span: [x0, z0, width, depth] } = garden()
  const cell = Math.floor(((z - z0) / depth) * rows) * columns + Math.floor(((x - x0) / width) * columns)
  return { top: DataUtils.fromHalfFloat(values[cell * 2]), open: DataUtils.fromHalfFloat(values[cell * 2 + 1]) }
}

it('sees the roof over a room and the paving outside it', () => {
  expect(look(-0.5, 0).top).toBeCloseTo(0.9, 2)
  expect(look(0.2, 0).top).toBeCloseTo(0.1, 2)
})

it('lets rain through leaves', () => {
  expect(look(0.65, 0).top).toBeCloseTo(0.1, 2)
})

it('finds room for a puddle in the middle of a surface but not along its edge', () => {
  expect(look(0.5, 0).open).toBe(1)
  expect(look(0.995, 0).open).toBeLessThan(0.7)
})

it('knows water from what stands in it', () => {
  const s = new Sculptor()
  box(s, [-1, 1], [0, 0.4], [-1, 1], water)
  box(s, [-1, 0], [0.4, 0.6], [-1, 1], stone)
  const { pools, columns, rows } = castShelter(s.build(), null)
  const middle = Math.floor(rows / 2) * columns
  expect(pools[middle + Math.floor(columns * 0.25)]).toBe(0)
  expect(pools[middle + Math.floor(columns * 0.75)]).toBe(1)
})

it('sees the same when it looks a little at a time', async () => {
  const pause = vi.fn(async () => {})
  expect(await castShelterSlowly(solidGarden(), null, pause)).toEqual(garden())
  expect(pause).toHaveBeenCalled()
})
