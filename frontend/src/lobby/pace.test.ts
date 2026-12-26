import { expect, it } from 'vitest'
import { createPace } from './pace'

it('is quick at first, and never outruns the server', () => {
  const pace = createPace()
  const waits: number[] = []
  let held = 6 // the server's burst, refilled by one a second
  let now = 1_000_000
  for (let i = 0; i < 40; i++) {
    expect(--held).toBeGreaterThanOrEqual(0)
    const wait = pace(now)
    waits.push(wait)
    now += wait
    held = Math.min(6, held + wait / 1_000)
  }
  expect(waits.slice(0, 4)).toEqual([250, 250, 250, 250])
  expect(waits.at(-1)).toBe(1_000)
  expect(pace(now + 10_000)).toBe(250)
})
