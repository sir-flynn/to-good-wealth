import { expect, it } from 'vitest'
import { packed, shapeOf, SLOTS, values } from './shape'

const corner = { position: values([0, 0, 0, 5, 0, 0, 0, 7, 0], 3), normal: values([0, 0.6, -0.8, 0, 1, 0, -1, 0, 0], 3), metres: values([0, 0, 5, 0, 0, 7], 2) }

it('packs ways and colours so finely that nobody can see it, and leaves the rest as it is', () => {
  const colours = [0, 0.0031, 1, 0.25, 0.5, 0.75, 0.9, 0.1, 0.2]
  const shape = shapeOf({ ...corner, color: values(colours, 3) }, [0, 1, 2])
  const { attributes: { position, normal, metres, color }, index, ball } = packed(shape)
  const read = (array: ArrayLike<number>, most: number) => Array.from(array).filter((_, i) => i % SLOTS < 3).map((value) => value / most)
  read(normal.array, 32767).forEach((value, i) => expect(value).toBeCloseTo(corner.normal.array[i], 4))
  read(color.array, 65535).forEach((value, i) => expect(value).toBeCloseTo(colours[i], 4))
  expect([normal.size, color.size, normal.whole, color.whole]).toEqual([3, 3, true, true])
  expect([position, metres, ball]).toEqual([shape.attributes.position, shape.attributes.metres, shape.ball])
  expect([...index!]).toEqual([0, 1, 2])
  expect(index).toBeInstanceOf(Uint16Array)
  expect(packed(packed(shape))).toEqual(packed(shape))
})

it('keeps the corners of a face once, and only if all that is said of them is the same', () => {
  const [a, b, c, d] = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]
  const face = (z: number) => [a, b, c, a, c, d].flatMap(([x, y]) => [x, y, z])
  const position = values([...face(0), ...face(1)], 3)
  const metres = values(Array.from({ length: 24 }, (_, i) => (i === 9 ? 1 : 0)), 2) // the third corner of the first face, the second time
  const whole = packed(shapeOf({ position, metres }))
  expect(whole.attributes.position.array.length / 3).toBe(9)
  expect([...whole.index!]).toEqual([0, 1, 2, 0, 3, 4, 5, 6, 7, 5, 7, 8])
  const drawn = [...whole.index!].flatMap((i) => [...whole.attributes.position.array.slice(i * 3, i * 3 + 3)])
  expect(drawn).toEqual([...position.array])
  const loose = shapeOf({ ...corner })
  expect(packed(loose).index).toBeNull()
})

it('leaves numbers alone that would not fit', () => {
  const bright = values([0, 1.5, 0, 1, 1, 1, 0, 0, 0], 3)
  expect(packed(shapeOf({ ...corner, color: bright })).attributes.color).toBe(bright)
  const seen = values([0.1, 0.2, 0.3, 1, 0.1, 0.2, 0.3, 1, 0.1, 0.2, 0.3, 1], 4)
  expect(packed(shapeOf({ ...corner, color: seen })).attributes.color).toBe(seen)
  const many = values(new Float32Array(65535 * 3), 3)
  expect(packed(shapeOf({ position: many }, [0, 65534, 1])).index).toBeInstanceOf(Uint32Array)
})
