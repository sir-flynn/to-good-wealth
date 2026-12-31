import { BufferGeometry } from 'three'
import { expect, it, vi } from 'vitest'
import { createDreamCache } from './dreamCache'
import type { SculptureId } from './loadDream'

function setUp(limit: number) {
  const freed: SculptureId[] = []
  const sculpt = vi.fn(async (dreamId: SculptureId) => {
    const solid = new BufferGeometry()
    solid.addEventListener('dispose', () => freed.push(dreamId))
    return { solid, glass: null }
  })
  return { freed, sculpt, cache: createDreamCache(sculpt, limit) }
}

it('sculpts a dream once, however often it is wanted', async () => {
  const { sculpt, cache } = setUp(2)
  const first = cache.borrow('aqualot', 'high')
  const second = cache.borrow('aqualot', 'high')
  expect(await first.model).toBe(await second.model)
  first.giveBack()
  second.giveBack()
  expect(cache.has('aqualot', 'high')).toBe(true)
  expect(cache.has('aqualot', 'low')).toBe(false)
  expect(sculpt).toHaveBeenCalledTimes(1)
})

it('frees the one wanted longest ago, but never one on screen', async () => {
  const { freed, cache } = setUp(2)
  const onScreen = cache.borrow('aqualot', 'high')
  await onScreen.model
  for (const dreamId of ['starbonne', 'city-farm', 'town-hall'] as const) {
    const loan = cache.borrow(dreamId, 'high')
    await loan.model
    loan.giveBack()
  }
  expect(freed).toEqual(['starbonne', 'city-farm'])
  onScreen.giveBack()
  onScreen.giveBack()
  const next = cache.borrow('race-crew', 'high')
  await next.model
  expect(freed).toEqual(['starbonne', 'city-farm', 'aqualot'])
})

it('forgets a failure, so asking again can succeed', async () => {
  const { sculpt, cache } = setUp(2)
  sculpt.mockRejectedValueOnce(new Error('offline'))
  const failed = cache.borrow('aqualot', 'high')
  await expect(failed.model).rejects.toThrow('offline')
  failed.giveBack()
  await expect(cache.borrow('aqualot', 'high').model).resolves.toBeTruthy()
})

it('has nothing made that nobody waits for any more, unless they ask again at once', async () => {
  vi.useFakeTimers()
  const signals: AbortSignal[] = []
  const cache = createDreamCache((_dreamId, _detail, unwanted) => {
    signals.push(unwanted)
    return new Promise((_, reject) => { unwanted.addEventListener('abort', () => reject(new Error('dropped'))) })
  }, 2)
  const [first, second] = [cache.borrow('aqualot', 'high'), cache.borrow('aqualot', 'high')]
  first.giveBack()
  vi.runAllTimers()
  expect(signals[0].aborted).toBe(false) // the other still waits
  second.giveBack()
  const again = cache.borrow('aqualot', 'high')
  vi.runAllTimers()
  expect(signals.map(({ aborted }) => aborted)).toEqual([false])
  again.giveBack()
  vi.runAllTimers()
  await expect(again.model).rejects.toThrow('dropped')
  cache.borrow('aqualot', 'high')
  expect(signals.map(({ aborted }) => aborted)).toEqual([true, false])
  vi.useRealTimers()
})
