import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fetchFile, SILENT_MS } from './fetchFile'

const wanted = { url: '/assets/world/isle.bin', bytes: 4, afresh: false }
const forEver = () => new AbortController().signal
let send: ReadableStreamDefaultController<Uint8Array>

/** A server that answers at once and then sends whatever the test has it send. As in a browser, giving up ends the stream. */
function serve(answers = true) {
  vi.stubGlobal('fetch', (_: string, { signal }: { signal: AbortSignal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => {
      send?.error(signal.reason)
      reject(signal.reason)
    })
    const body = new ReadableStream<Uint8Array>({ start(controller) { send = controller } })
    if (answers) resolve(new Response(body))
  }))
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('waits for a connection that is slow but alive', async () => {
  serve()
  const file = fetchFile(wanted, forEver())
  for (let i = 0; i < 4; i++) {
    await vi.advanceTimersByTimeAsync(SILENT_MS - 1000)
    send.enqueue(new Uint8Array([i]))
  }
  await vi.advanceTimersByTimeAsync(0)
  send.close()
  expect([...await file]).toEqual([0, 1, 2, 3])
  expect(vi.getTimerCount()).toBe(0)
})

it.each([['stops half way', true], ['never answers', false]])('gives up on one that %s', async (_, answers) => {
  serve(answers)
  const told = fetchFile(wanted, forEver()).catch((error: Error) => error.message)
  await vi.advanceTimersByTimeAsync(0)
  if (answers) send.enqueue(new Uint8Array([1]))
  await vi.advanceTimersByTimeAsync(SILENT_MS + 1)
  expect(await told).toBe('The map stopped coming')
})

it('keeps no more than was promised, and takes no less', async () => {
  for (const [sent, told] of [[5, 'larger than it should be'], [3, 'cut short']] as const) {
    serve()
    const file = fetchFile(wanted, forEver()).catch((error: Error) => error.message)
    await vi.advanceTimersByTimeAsync(0)
    send.enqueue(new Uint8Array(sent))
    if (sent === 3) send.close()
    expect(await file).toContain(told)
  }
})

it('stops when nobody wants it any more', async () => {
  serve()
  const stop = new AbortController()
  const told = fetchFile(wanted, stop.signal).catch((reason) => reason)
  await vi.advanceTimersByTimeAsync(0)
  stop.abort('enough')
  expect(await told).toBe('enough')
})
