import type { DreamId } from '../../../net/protocol'
import type { Detail } from '../../materials/solid'
import type { ModelGeometry } from '../../sculpt/model'
import type { Delivery, Order } from './dreamWorker'
import { unpack } from './packed'

interface Waiting { resolve: (model: ModelGeometry) => void; reject: (reason: Error) => void }
interface Workshop { worker: Worker; waiting: Map<number, Waiting> }

let open: Workshop | null = null
let lastId = 0

/** Takes no more orders, and closes once those in hand are done. */
function retire(shop: Workshop) {
  if (open === shop) open = null
  if (shop.waiting.size === 0) shop.worker.terminate()
}

function start(): Workshop {
  const shop: Workshop = { worker: new Worker(new URL('./dreamWorker.ts', import.meta.url), { type: 'module' }), waiting: new Map() }
  shop.worker.addEventListener('message', ({ data: { id, model } }: MessageEvent<Delivery>) => {
    const order = shop.waiting.get(id)
    shop.waiting.delete(id)
    if (model) order?.resolve(unpack(model))
    else order?.reject(new Error('The sculpture could not be downloaded.'))
    // a browser may remember that a file failed to load, so the next try needs a worker that has never asked for it
    if (!model || open !== shop) retire(shop)
  })
  shop.worker.addEventListener('error', () => {
    for (const { reject } of shop.waiting.values()) reject(new Error('The worker stopped.'))
    shop.waiting.clear()
    retire(shop)
  })
  return shop
}

/** Has a dream sculpted away from the page. Rejects if its files cannot be fetched; asking again tries afresh. */
export function sculpt(dreamId: DreamId, detail: Detail): Promise<ModelGeometry> {
  const shop = (open ??= start())
  return new Promise((resolve, reject) => {
    const order: Order = { id: ++lastId, dreamId, detail }
    shop.waiting.set(order.id, { resolve, reject })
    shop.worker.postMessage(order)
  })
}
