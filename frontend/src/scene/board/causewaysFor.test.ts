import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Causeways } from './buildCauseways'

const layCauseways = vi.hoisted(() => vi.fn())
vi.mock('../../models/dreams/load/workshop', () => ({ layCauseways }))

const level = { detail: 'low', surface: 'plain' } as const
let causewaysFor: typeof import('./causewaysFor').causewaysFor
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.doUnmock('./buildCauseways')
})
beforeEach(async () => {
  vi.stubGlobal('window', new EventTarget())
  layCauseways.mockReset()
  vi.resetModules()
  causewaysFor = (await import('./causewaysFor')).causewaysFor
})

it('has them laid once for each level, and marks them so that a level already laid never blinks', async () => {
  const laid = {} as Causeways
  layCauseways.mockResolvedValue(laid)
  const first = causewaysFor(level)
  expect(await first).toBe(laid)
  expect(causewaysFor({ ...level })).toBe(first)
  expect(first).toMatchObject({ status: 'fulfilled', value: laid })
  await causewaysFor({ detail: 'high', surface: 'fine' })
  expect(layCauseways).toHaveBeenCalledTimes(2)
})

it('lays them on the page where there is no worker to be had', async () => {
  layCauseways.mockRejectedValue(new Error('The worker stopped.'))
  expect((await causewaysFor(level)).stone.length).toBeGreaterThan(0)
})

it('asks again until they are there, where neither the worker nor its files can be had', async () => {
  vi.useFakeTimers()
  const laid = {} as Causeways
  layCauseways.mockRejectedValueOnce(new Error('The worker stopped.')).mockResolvedValue(laid)
  vi.doMock('./buildCauseways', () => { throw new Error('no line') })
  const coming = causewaysFor(level)
  await vi.advanceTimersByTimeAsync(5_000)
  expect(await coming).toBe(laid)
})
