import type { Piece } from './pieces'
import type { Answer, Ask } from './placeWorker'

const openWorker = () => new Worker(new URL('./placeWorker.ts', import.meta.url), { type: 'module' })

/** Has a worker make a place, and gives its pieces one by one. The next is only made once the last has been dealt with. */
export async function* piecesOf(wanted: Exclude<Ask, 'next'>, signal: AbortSignal, start: () => Worker = openWorker): AsyncGenerator<Piece> {
  signal.throwIfAborted()
  const worker = start()
  const ask = (message: Ask) => new Promise<Answer>((resolve, reject) => {
    signal.throwIfAborted() // it may have been given up while the last piece was dealt with
    const settle = <T>(finish: (value: T) => void) => (value: T) => {
      signal.removeEventListener('abort', abort)
      finish(value)
    }
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    worker.onmessage = ({ data }: MessageEvent<Answer>) => settle(resolve)(data)
    worker.onerror = () => settle(reject)(new Error('The worker stopped.'))
    worker.onmessageerror = () => settle(reject)(new Error('The worker sent something that cannot be read.'))
    worker.postMessage(message)
  })
  try {
    for (let answer = await ask(wanted); !('done' in answer); answer = await ask('next')) {
      if ('problem' in answer) throw new Error(answer.problem)
      yield answer.piece
    }
  } finally {
    worker.terminate()
  }
}
