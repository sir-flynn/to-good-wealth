import type { Drawn, Failed, Farewell, Order } from './worker'

export interface Studio {
  /** Draws a town, or the rest of one that was drawn before under the same name. The shape of the statue goes with the order, and is not to be used again. */
  draw(order: Omit<Order, 'id'>): Promise<Drawn>
  forget(of: string): void
  dispose(): void
}
interface Waiting { resolve(drawn: Drawn): void; reject(reason: Error): void; timer: ReturnType<typeof setTimeout> }

/** A worker that has not answered for this long is not going to. */
export const SILENT_MS = 30_000

const openWorker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })

/** The worker, as the page sees it. After any failure, or a long silence, the next order goes to a new one, since a browser may remember that a file did not come. */
export function openStudio(start: () => Worker = openWorker): Studio {
  const waiting = new Map<number, Waiting>()
  let worker: Worker | null = null
  let lastId = 0

  function close(why: string) {
    worker?.terminate()
    worker = null
    for (const { reject, timer } of waiting.values()) {
      clearTimeout(timer)
      reject(new Error(why))
    }
    waiting.clear()
  }
  /** A page that was put to sleep wakes with every timer due at once, and its worker has slept as long. So the wait only counts if it ended on time. */
  function listen(id: number) {
    const due = performance.now() + SILENT_MS
    return setTimeout(() => {
      const asked = waiting.get(id)
      if (!asked) return
      if (performance.now() > due + SILENT_MS / 10) asked.timer = listen(id)
      else close('The worker went silent.')
    }, SILENT_MS)
  }
  function open() {
    const begun = start()
    begun.addEventListener('message', ({ data }: MessageEvent<Drawn | Failed>) => {
      if (worker !== begun) return
      if ('problem' in data) return close(data.problem)
      const asked = waiting.get(data.id)
      waiting.delete(data.id)
      clearTimeout(asked?.timer)
      asked?.resolve(data)
    })
    begun.addEventListener('error', () => { if (worker === begun) close('The worker stopped.') })
    return begun
  }
  return {
    draw: (order) => new Promise((resolve, reject) => {
      const id = ++lastId
      worker ??= open()
      waiting.set(id, { resolve, reject, timer: listen(id) })
      worker.postMessage({ ...order, id } satisfies Order, [order.statue.corners.buffer, order.statue.faces.buffer])
    }),
    forget: (of) => worker?.postMessage({ forget: of } satisfies Farewell),
    dispose: () => close('The towns were put away.'),
  }
}
