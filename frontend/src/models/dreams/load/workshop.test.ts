import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { buildModel } from '../../sculpt/model'
import type { Delivery, Order } from './dreamWorker'
import { pack } from './packed'
import { buildPlinth } from './plinth'

/** A worker that makes nothing until it is told to. */
class Idle extends EventTarget {
  static all: Idle[] = []
  orders: Order[] = []
  closed = false
  constructor() {
    super()
    Idle.all.push(this)
  }
  postMessage(order: Order) { this.orders.push(order) }
  terminate() { this.closed = true }
  deliver(id: number, made: Delivery['made']) { this.dispatchEvent(new MessageEvent('message', { data: { id, made } })) }
}

const made = () => pack(buildModel(buildPlinth, 'low'))
let workshop: typeof import('./workshop')
beforeEach(async () => {
  Idle.all = []
  vi.stubGlobal('Worker', Idle)
  vi.resetModules()
  workshop = await import('./workshop')
})
afterEach(() => { vi.unstubAllGlobals() })

it('tells the worker what nobody wants any more, and pays no heed if it comes after all', async () => {
  const [stop, wanted] = [new AbortController(), new AbortController()]
  const dropped = workshop.sculpt('starbonne', 'high', stop.signal)
  const kept = workshop.sculpt('lake-cabin', 'high', wanted.signal)
  const [worker] = Idle.all
  const [first, second] = worker.orders
  stop.abort()
  await expect(dropped).rejects.toThrow('Nobody wants it')
  expect(worker.orders.at(-1)).toEqual({ id: first.id, wanted: null })
  worker.deliver(first.id, made())
  worker.deliver(second.id, made())
  expect((await kept).solid.index!.count).toBeGreaterThan(0)
  wanted.abort() // too late to matter
  expect(worker.orders).toHaveLength(3)
  expect(worker.closed).toBe(false)
})

it('takes a new worker after a failure, and closes the old one once nobody waits for it', async () => {
  const stop = new AbortController()
  const failed = workshop.sculpt('starbonne', 'high', new AbortController().signal)
  const waiting = workshop.sculpt('lake-cabin', 'high', stop.signal)
  const [old] = Idle.all
  old.deliver(old.orders[0].id, null)
  await expect(failed).rejects.toThrow('downloaded')
  expect(old.closed).toBe(false)
  void workshop.sculpt('starbonne', 'high', new AbortController().signal)
  expect(Idle.all).toHaveLength(2)
  stop.abort()
  await expect(waiting).rejects.toThrow()
  expect(old.closed).toBe(true)
})

it('tells the worker of rooms that nobody wants any more', async () => {
  const stop = new AbortController()
  const dropped = workshop.furnish('fine', 'rooms', stop.signal)
  const [worker] = Idle.all
  stop.abort()
  await expect(dropped).rejects.toThrow('Nobody wants it')
  expect(worker.orders).toEqual([{ id: 1, wanted: { rooms: 'fine', part: 'rooms' } }, { id: 1, wanted: null }])
})

it('gives up on a worker that never answers, and waits longer for the next', async () => {
  vi.useFakeTimers()
  const never = () => new AbortController().signal
  const patience = workshop.SILENT_MS
  const failed = [workshop.sculpt('starbonne', 'high', never()), workshop.sculpt('lake-cabin', 'high', never())].map((made) => expect(made).rejects.toThrow('silent'))
  const [silent] = Idle.all
  await vi.advanceTimersByTimeAsync(patience - 1)
  expect(silent.closed).toBe(false)
  silent.deliver(0, null) // a word about anything is a sign of life
  failed.push(expect(workshop.sculpt('starbonne', 'high', never())).rejects.toThrow('silent')) // and a failure has the next go to a new one
  await vi.advanceTimersByTimeAsync(patience - 1)
  expect(silent.closed).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  await Promise.all(failed)
  expect(silent.closed).toBe(true)
  void workshop.sculpt('starbonne', 'high', never()).catch(() => {})
  const last = Idle.all.at(-1)!
  await vi.advanceTimersByTimeAsync(patience * 2 - 1)
  expect(last.closed).toBe(false)
  vi.useRealTimers()
})

it('does not blame a worker that has slept as long as the page, nor one that nobody waits for', async () => {
  vi.useFakeTimers()
  const stop = new AbortController()
  const dropped = expect(workshop.sculpt('starbonne', 'high', stop.signal)).rejects.toThrow('Nobody')
  const [worker] = Idle.all
  const now = vi.spyOn(performance, 'now').mockReturnValue(workshop.SILENT_MS * 20)
  await vi.advanceTimersByTimeAsync(workshop.SILENT_MS)
  now.mockRestore()
  expect(worker.closed).toBe(false)
  stop.abort()
  await dropped
  await vi.advanceTimersByTimeAsync(workshop.SILENT_MS * 50)
  expect(worker.closed).toBe(false)
  vi.useRealTimers()
})
