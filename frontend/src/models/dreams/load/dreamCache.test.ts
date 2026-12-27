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
  const first = cache.borrow('aqua', 'high')
  const second = cache.borrow('aqua', 'high')
  expect(await first.model).toBe(await second.model)
  first.giveBack()
  second.giveBack()
  expect(cache.has('aqua', 'high')).toBe(true)
  expect(cache.has('aqua', 'low')).toBe(false)
  expect(sculpt).toHaveBeenCalledTimes(1)
})

it('frees the one wanted longest ago, but never one on screen', async () => {
  const { freed, cache } = setUp(2)
  const onScreen = cache.borrow('aqua', 'high')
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
  expect(freed).toEqual(['starbonne', 'city-farm', 'aqua'])
})

it('forgets a failure, so asking again can succeed', async () => {
  const { sculpt, cache } = setUp(2)
  sculpt.mockRejectedValueOnce(new Error('offline'))
  const failed = cache.borrow('aqua', 'high')
  await expect(failed.model).rejects.toThrow('offline')
  failed.giveBack()
  await expect(cache.borrow('aqua', 'high').model).resolves.toBeTruthy()
})
