import { expect, it, vi } from 'vitest'
import { FAR } from './draw/detail'
import { openStudio } from './studio'
import type { Drawn, Failed, Farewell, Order } from './worker'

/** Stands in for the worker, which needs a browser. tools/towns/look.mjs tries the real one. */
class FakeWorker extends EventTarget {
  sent: (Order | Farewell)[] = []
  terminate = vi.fn()
  postMessage(message: Order | Farewell) { this.sent.push(message) }
  reply(data: Partial<Drawn> | Failed) { this.dispatchEvent(new MessageEvent('message', { data })) }
}
function setUp() {
  const workers: FakeWorker[] = []
  const studio = openStudio(() => {
    workers.push(new FakeWorker())
    return workers.at(-1) as unknown as Worker
  })
  const draw = (of: string) => studio.draw({ of, detail: FAR.low, statue: { corners: new Float32Array(3), faces: new Uint32Array(3) } } as unknown as Order)
  return { studio, workers, draw }
}

it('starts no worker until there is something to draw, and gives each answer to whoever asked', async () => {
  const { studio, workers, draw } = setUp()
  studio.forget('ada near')
  expect(workers).toHaveLength(0)
  const [one, two] = [draw('ada far'), draw('bea far')]
  expect(workers).toHaveLength(1)
  workers[0].reply({ id: 2, fresh: 2 })
  workers[0].reply({ id: 1, fresh: 1 })
  expect([(await one).fresh, (await two).fresh]).toEqual([1, 2])
})

it.each([
  ['stops', (worker: FakeWorker) => worker.dispatchEvent(new Event('error')), 'The worker stopped.'],
  ['cannot have a ground plan', (worker: FakeWorker) => worker.reply({ id: 1, problem: 'offline' }), 'offline'],
])('says so when the worker %s, and gives the next order to a new one', async (_, fail, why) => {
  const { workers, draw } = setUp()
  const first = draw('ada far')
  fail(workers[0])
  await expect(first).rejects.toThrow(why)
  expect(workers[0].terminate).toHaveBeenCalled()
  void draw('ada far')
  expect(workers).toHaveLength(2)
})

it('closes the worker when the game is left', async () => {
  const { studio, workers, draw } = setUp()
  const asked = draw('ada far')
  studio.dispose()
  await expect(asked).rejects.toThrow('put away')
  expect(workers[0].terminate).toHaveBeenCalled()
})
