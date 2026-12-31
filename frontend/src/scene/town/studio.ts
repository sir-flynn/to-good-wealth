import type { Drawn, Failed, Farewell, Order } from './worker'

export interface Studio {
  /** Draws a town, or the rest of one that was drawn before under the same name. The shape of the statue goes with the order, and is not to be used again. */
  draw(order: Omit<Order, 'id'>): Promise<Drawn>
  forget(of: string): void
  dispose(): void
}
interface Waiting { resolve(drawn: Drawn): void; reject(reason: Error): void }

const openWorker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })

/** The worker, as the page sees it. After any failure the next order goes to a new one, since a browser may remember that a file did not come. */
export function openStudio(start: () => Worker = openWorker): Studio {
  const waiting = new Map<number, Waiting>()
  let worker: Worker | null = null
  let lastId = 0

  function close(why: string) {
    worker?.terminate()
    worker = null
    for (const { reject } of waiting.values()) reject(new Error(why))
    waiting.clear()
  }
  function open() {
    const begun = start()
    begun.addEventListener('message', ({ data }: MessageEvent<Drawn | Failed>) => {
      if (worker !== begun) return
      if ('problem' in data) return close(data.problem)
      waiting.get(data.id)?.resolve(data)
      waiting.delete(data.id)
    })
    begun.addEventListener('error', () => { if (worker === begun) close('The worker stopped.') })
    return begun
  }
  return {
    draw: (order) => new Promise((resolve, reject) => {
      const id = ++lastId
      worker ??= open()
      waiting.set(id, { resolve, reject })
      worker.postMessage({ ...order, id } satisfies Order, [order.statue.corners.buffer, order.statue.faces.buffer])
    }),
    forget: (of) => worker?.postMessage({ forget: of } satisfies Farewell),
    dispose: () => close('The towns were put away.'),
  }
}
