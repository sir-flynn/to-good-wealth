import type { Causeways } from '../../../scene/board/buildCauseways'
import type { Fineness } from '../../../scene/board/mason'
import { type PackedCauseways, unpackCauseways } from '../../../scene/board/packedCauseways'
import type { Detail } from '../../materials/solid'
import type { ModelGeometry } from '../../sculpt/model'
import type { RoomsGeometry } from '../../house/rooms/build'
import { type PackedRooms, unpackRooms } from '../../house/rooms/packedRooms'
import type { Making, Part } from '../../house/rooms/setting'
import type { Delivery, Order, Wanted } from './dreamWorker'
import type { SculptureId } from './loadDream'
import { type PackedModel, unpack } from './packed'

interface Waiting { resolve: (made: NonNullable<Delivery['made']>) => void; reject: (reason: Error) => void }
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
  shop.worker.addEventListener('message', ({ data: { id, made } }: MessageEvent<Delivery>) => {
    const order = shop.waiting.get(id)
    shop.waiting.delete(id)
    if (made) order?.resolve(made)
    else order?.reject(new Error('It could not be downloaded.'))
    // a browser may remember that a file failed to load, so the next try needs a worker that has never asked for it
    if (!made || open !== shop) retire(shop)
  })
  shop.worker.addEventListener('error', () => {
    for (const { reject } of shop.waiting.values()) reject(new Error('The worker stopped.'))
    shop.waiting.clear()
    retire(shop)
  })
  return shop
}

/** Has something made away from the page. Rejects if its files cannot be fetched, or once `unwanted` says so; asking again tries afresh. */
function order(wanted: Wanted, unwanted?: AbortSignal): Promise<NonNullable<Delivery['made']>> {
  const shop = (open ??= start())
  const id = ++lastId
  const send = (order: Order) => shop.worker.postMessage(order)
  return new Promise((resolve, reject) => {
    const drop = () => {
      if (!shop.waiting.delete(id)) return
      send({ id, wanted: null })
      reject(new Error('Nobody wants it any more.'))
      if (open !== shop) retire(shop)
    }
    const settled = () => unwanted?.removeEventListener('abort', drop) // what is made is kept, and need not keep this too
    shop.waiting.set(id, { resolve: (made) => { settled(); resolve(made) }, reject: (reason) => { settled(); reject(reason) } })
    send({ id, wanted })
    unwanted?.addEventListener('abort', drop, { once: true })
  })
}

export const sculpt = async (dreamId: SculptureId, detail: Detail, unwanted: AbortSignal): Promise<ModelGeometry> =>
  unpack(await order({ dreamId, detail }, unwanted) as PackedModel)

export const furnish = async (rooms: Making, part: Part, unwanted?: AbortSignal): Promise<RoomsGeometry> => unpackRooms(await order({ rooms, part }, unwanted) as PackedRooms)

export const layCauseways = async (causeways: Fineness): Promise<Causeways> => unpackCauseways(await order({ causeways }) as PackedCauseways)
