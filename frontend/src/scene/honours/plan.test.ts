import { expect, it } from 'vitest'
import { LASTS_S, poseAt, TOUCHES } from './plan'

it('is over within five seconds, and leaves nothing behind', () => {
  expect(LASTS_S).toBeLessThanOrEqual(5)
  expect(poseAt(0).here).toBe(0)
  expect(poseAt(LASTS_S).here).toBe(0)
  expect(poseAt(LASTS_S + 1).here).toBe(0)
})

it('touches one side and then the other, with a light each time, and rises in between', () => {
  const [first, second] = TOUCHES.map(poseAt)
  expect([first.side, first.above, first.light]).toEqual([-1, 0, 1])
  expect([second.side, second.above, second.light]).toEqual([1, 0, 1])
  const between = poseAt((TOUCHES[0] + TOUCHES[1]) / 2)
  expect(between.above).toBeGreaterThan(0.4)
  expect(between.light).toBe(0)
})

it('never jumps', () => {
  for (let at = 0; at < LASTS_S; at += 0.02) {
    const [a, b] = [poseAt(at), poseAt(at + 0.02)]
    for (const key of ['here', 'side', 'above', 'lean', 'light'] as const) expect(Math.abs(a[key] - b[key]), `${key} at ${at}`).toBeLessThan(0.1)
  }
})
