import { expect, it, vi } from 'vitest'
import { testCatalogue } from './fixtures'
import type { Reply, Request } from './mapWorker'
import { createUnpacker } from './unpacker'

const [world, isle] = testCatalogue.maps

/** Stands in for the worker, which needs a browser. trial.mjs tries the real one. */
class FakeWorker extends EventTarget {
  sent: Request[] = []
  terminate = vi.fn()
  postMessage(message: Request) { this.sent.push(message) }
  reply(data: Reply) { this.dispatchEvent(new MessageEvent('message', { data })) }
}

function setUp() {
  const workers: FakeWorker[] = []
  const unpacker = createUnpacker(() => {
    const worker = new FakeWorker()
    workers.push(worker)
    return worker as unknown as Worker
  })
  return { unpacker, workers }
}
const forEver = () => new AbortController().signal

it('starts no worker until something is wanted, and one is enough', async () => {
  const { unpacker, workers } = setUp()
  expect(workers).toHaveLength(0)
  void unpacker.unpack(world, forEver())
  void unpacker.unpack(isle, forEver(), true)
  expect(workers).toHaveLength(1)
  expect(workers[0].sent).toEqual([
    { id: 1, url: '/assets/world/world-fine.bin', bytes: 10, afresh: false }, { id: 2, url: '/assets/world/isle-1-fine.bin', bytes: 10, afresh: true },
  ])
})

it('gives each answer to whoever asked', async () => {
  const { unpacker, workers } = setUp()
  const [one, two] = [unpacker.unpack(world, forEver()), unpacker.unpack(isle, forEver())]
  const map = { map: { pictures: {} } } as Extract<Reply, { unpacked: unknown }>['unpacked']
  workers[0].reply({ id: 2, problem: 'cut short' })
  workers[0].reply({ id: 1, unpacked: map })
  await expect(two).rejects.toThrow('cut short')
  expect(await one).toBe(map)
})

it('tells the worker to stop, and closes pictures that come too late', async () => {
  const { unpacker, workers } = setUp()
  const stop = new AbortController()
  const asked = unpacker.unpack(world, stop.signal)
  stop.abort(new Error('changed my mind'))
  await expect(asked).rejects.toThrow('changed my mind')
  expect(workers[0].sent.at(-1)).toEqual({ id: 1, stop: true })
  const close = vi.fn()
  workers[0].reply({ id: 1, unpacked: { map: { pictures: { colour: { width: 1, height: 1, strips: [{ close }, { close }] } } } } as never })
  expect(close).toHaveBeenCalledTimes(2)
})

it('fails everything in hand when the worker stops, and starts another for what comes next', async () => {
  const { unpacker, workers } = setUp()
  const asked = unpacker.unpack(world, forEver())
  workers[0].dispatchEvent(new Event('error'))
  await expect(asked).rejects.toThrow('The worker stopped.')
  expect(workers[0].terminate).toHaveBeenCalled()
  void unpacker.unpack(world, forEver())
  expect(workers).toHaveLength(2)
})
