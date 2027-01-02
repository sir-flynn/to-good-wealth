import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { persist } from './persist'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const offline = () => Promise.reject(new Error('offline'))

it('tries again after a failure, and stops once it has succeeded', async () => {
  const attempt = vi.fn(async () => 'done').mockImplementationOnce(offline)
  const onFailure = vi.fn()
  persist(attempt, onFailure)
  await vi.advanceTimersByTimeAsync(999)
  expect(attempt).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(1)
  expect(attempt).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(120_000)
  window.dispatchEvent(new Event('online'))
  expect(attempt).toHaveBeenCalledTimes(2)
  expect(onFailure.mock.calls).toEqual([[1]])
})

it('waits longer each time, but not once the line is back', async () => {
  const attempt = vi.fn(offline)
  const stop = persist(attempt, () => {})
  await vi.advanceTimersByTimeAsync(1_000 + 3_000 + 9_000)
  expect(attempt).toHaveBeenCalledTimes(4)
  await vi.advanceTimersByTimeAsync(29_000)
  expect(attempt).toHaveBeenCalledTimes(4)
  window.dispatchEvent(new Event('online'))
  expect(attempt).toHaveBeenCalledTimes(5)
  await vi.advanceTimersByTimeAsync(0)
  stop()
  await vi.advanceTimersByTimeAsync(120_000)
  expect(attempt).toHaveBeenCalledTimes(5)
})
