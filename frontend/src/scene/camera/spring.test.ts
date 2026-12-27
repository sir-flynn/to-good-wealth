import { expect, it } from 'vitest'
import { at, spring } from './spring'

const FRAME = 1 / 60

it('sets off gently, never overshoots, and is there in its time', () => {
  const moving = at(0)
  const path = Array.from({ length: 120 }, () => spring(moving, 10, 2, FRAME))
  expect(path[0]).toBeLessThan(0.1)
  expect(path.every((value, i) => value <= 10 && value >= (path[i - 1] ?? 0))).toBe(true)
  expect(path.at(-1)).toBeGreaterThan(9.8)
})

it('keeps its speed when it is given somewhere else to go', () => {
  const moving = at(0)
  for (let i = 0; i < 30; i++) spring(moving, 10, 2, FRAME)
  const { value, speed } = moving
  expect(spring(moving, 0, 2, FRAME)).toBeGreaterThan(value)
  expect(speed).toBeGreaterThan(0)
})

it('is there at once when it is given no time', () => {
  expect(spring(at(3), 8, 0, FRAME)).toBe(8)
})
