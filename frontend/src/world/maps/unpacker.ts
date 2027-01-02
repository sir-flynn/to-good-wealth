import type { WorldFile } from './catalogue'
import type { Reply, Request, Unpacked } from './mapWorker'

export interface Unpacker {
  /** Fetches a file and unpacks it away from the page. `afresh` when what was fetched before was no good. */
  unpack(file: WorldFile, signal: AbortSignal, afresh?: boolean): Promise<Unpacked>
  dispose(): void
}

interface Waiting { resolve: (unpacked: Unpacked) => void; reject: (reason: Error) => void }

const openWorker = () => new Worker(new URL('./mapWorker.ts', import.meta.url), { type: 'module' })

/** Pictures nobody is waiting for any more would otherwise hold their memory until the browser got round to them. */
function letGo(unpacked: Unpacked) {
  if ('map' in unpacked) for (const { strips } of Object.values(unpacked.map.pictures)) strips.forEach((strip) => strip.close())
}

export function createUnpacker(start: () => Worker = openWorker): Unpacker {
  const waiting = new Map<number, Waiting>()
  let worker: Worker | null = null
  let lastId = 0

  function stop(why: string) {
    worker?.terminate()
    worker = null
    for (const { reject } of waiting.values()) reject(new Error(why))
    waiting.clear()
  }

  function begin(): Worker {
    const begun = start()
    begun.addEventListener('message', ({ data }: MessageEvent<Reply>) => {
      const asked = waiting.get(data.id)
      waiting.delete(data.id)
      if ('problem' in data) asked?.reject(new Error(data.problem))
      else if (asked) asked.resolve(data.unpacked)
      else letGo(data.unpacked)
    })
    begun.addEventListener('error', () => {
      if (worker === begun) stop('The worker stopped.')
    })
    return begun
  }

  return {
    unpack({ file, bytes }, signal, afresh = false) {
      return new Promise((resolve, reject) => {
        if (signal.aborted) return reject(signal.reason)
        const id = ++lastId
        const using = (worker ??= begin())
        const give = (message: Request) => using.postMessage(message)
        const abort = () => {
          if (!waiting.delete(id)) return
          give({ id, stop: true })
          reject(signal.reason)
        }
        signal.addEventListener('abort', abort, { once: true })
        const finish = <T>(settle: (value: T) => void) => (value: T) => {
          signal.removeEventListener('abort', abort)
          settle(value)
        }
        waiting.set(id, { resolve: finish(resolve), reject: finish(reject) })
        give({ id, url: `/assets/world/${file}`, bytes, afresh })
      })
    },
    dispose: () => stop('The world was put away.'),
  }
}
