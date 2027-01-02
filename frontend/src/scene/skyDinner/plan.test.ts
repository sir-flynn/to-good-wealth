import { expect, it } from 'vitest'
import { AT, breathAt, shotAt, veilAt } from './plan'
import { BALCONY } from './seats'

const STEP = 1 / 60
const apart = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((value, i) => value - b[i]))

it.each([['wide', 0], ['tall', 1], ['in between', 0.5]])('never jumps in a %s window, and changes its speed gently', (_, tall) => {
  let [before, speed] = [shotAt(0, tall), 0]
  for (let second = STEP; second <= AT.end; second += STEP) {
    const now = shotAt(second, tall)
    const moved = apart(now.eye, before.eye) / STEP
    expect(moved, `at ${second}`).toBeLessThan(75)
    expect(Math.abs(moved - speed), `at ${second}`).toBeLessThan(1.6)
    expect(Math.abs(now.fov - before.fov)).toBeLessThan(0.1)
    ;[before, speed] = [now, moved]
  }
})

it('comes to rest at the table, above the near wall and looking down on it', () => {
  expect(apart(shotAt(AT.table).eye, shotAt(AT.table - STEP).eye) / STEP).toBeLessThan(0.05)
  const { eye: [, y, z], at } = shotAt(AT.table)
  expect(z).toBeGreaterThan(BALCONY.half)
  expect(y).toBeGreaterThan(3)
  expect(at[1]).toBeLessThan(y)
})

it('passes through neither the balcony nor the tower', () => {
  for (const tall of [0, 1]) for (let second = 0; second <= AT.end; second += STEP) {
    const { eye: [x, y, z] } = shotAt(second, tall)
    expect(x, `at ${second}`).toBeLessThan(3.5)
    const over = Math.abs(x) < BALCONY.half + 0.3 && Math.abs(z) < BALCONY.half + 0.3
    if (over) expect(y, `at ${second}`).toBeGreaterThan(1.9) // nobody's head is in the way
  }
})

it('breathes by a quarter of a metre at most, from where it came to rest, and then stops', () => {
  for (let second = 0; second < 100; second += 0.1) expect(Math.hypot(...breathAt(second, 1))).toBeLessThan(0.26)
  expect(breathAt(40, 0)).toEqual([0, 0, 0].map(() => expect.closeTo(0, 9)))
})

it('hides the change from the board to the tower and back behind the veil', () => {
  expect(veilAt(0)).toBe(0)
  expect(veilAt(AT.veiled)).toBeCloseTo(1)
  expect(veilAt(AT.clear)).toBe(0)
  expect(veilAt(AT.table)).toBe(0)
  expect(veilAt(AT.end - 0.55)).toBeCloseTo(1)
  expect(veilAt(AT.end)).toBe(0)
})
