import { expect, it, vi } from 'vitest'
import { testSite } from '../fixtures'
import { WHOLE } from '../detail'
import { piecesOf } from './maker'
import type { Piece } from './pieces'
import type { Answer, Ask } from './placeWorker'

/** Stands in for the worker, which needs a browser: npm run world:places tries the real one. */
function setUp(...answers: Answer[]) {
  const sent: Ask[] = []
  const worker = {
    onmessage: null as ((event: { data: Answer }) => void) | null, onerror: null as (() => void) | null, onmessageerror: null as (() => void) | null, terminate: vi.fn(),
    postMessage(message: Ask) {
      sent.push(message)
      const next = answers.shift()
      if (next) queueMicrotask(() => worker.onmessage?.({ data: next }))
    },
  }
  const stop = new AbortController()
  return { sent, worker, stop, pieces: piecesOf({ id: 'hotel', site: testSite, detail: WHOLE }, stop.signal, () => worker as unknown as Worker) }
}
const strip = (y: number): Piece => ({ kind: 'near', size: 2, y, strip: { width: 2, height: 1, dots: new Uint8Array(8) } })

it('asks for the next piece only when the last has been dealt with', async () => {
  const { sent, pieces, worker } = setUp({ piece: strip(0) }, { piece: strip(1) }, { done: true })
  expect((await pieces.next()).value).toEqual(strip(0))
  expect(sent).toEqual([{ id: 'hotel', site: testSite, detail: WHOLE }])
  expect((await pieces.next()).value).toEqual(strip(1))
  expect(sent).toHaveLength(2)
  expect((await pieces.next()).done).toBe(true)
  expect(worker.terminate).toHaveBeenCalled()
})

it('passes on what went wrong, and stops the worker', async () => {
  const { pieces, worker } = setUp({ problem: 'nobody has built it' })
  await expect(pieces.next()).rejects.toThrow('nobody has built it')
  expect(worker.terminate).toHaveBeenCalled()
})

it('notices a worker that falls over', async () => {
  const { pieces, worker } = setUp()
  const next = pieces.next()
  worker.onerror?.()
  await expect(next).rejects.toThrow('stopped')
  expect(worker.terminate).toHaveBeenCalled()
})

it('notices an answer that cannot be read', async () => {
  const { pieces, worker } = setUp()
  const next = pieces.next()
  worker.onmessageerror?.()
  await expect(next).rejects.toThrow('cannot be read')
  expect(worker.terminate).toHaveBeenCalled()
})

it('asks for nothing more once it was given up while the last piece was dealt with', async () => {
  const { pieces, worker, sent, stop } = setUp({ piece: strip(0) }, { piece: strip(1) })
  await pieces.next()
  stop.abort(new Error('changed my mind'))
  await expect(pieces.next()).rejects.toThrow('changed my mind')
  expect(sent).toHaveLength(1)
  expect(worker.terminate).toHaveBeenCalled()
})

it('stops as soon as the place is no longer wanted', async () => {
  const { pieces, worker, stop } = setUp()
  const next = pieces.next()
  stop.abort(new Error('changed my mind'))
  await expect(next).rejects.toThrow('changed my mind')
  expect(worker.terminate).toHaveBeenCalled()
})

it('starts no worker for what was given up before it began', async () => {
  const { pieces, sent, stop } = setUp()
  stop.abort(new Error('changed my mind'))
  await expect(pieces.next()).rejects.toThrow('changed my mind')
  expect(sent).toHaveLength(0)
})
