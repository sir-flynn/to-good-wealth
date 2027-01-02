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
interface Workshop { worker: Worker; waiting: Map<number, Waiting>; /** Runs while somebody waits, and begins again with every answer. */ silence?: ReturnType<typeof setTimeout> }

/** A worker that has said nothing for this long, while somebody waits, is not going to. */
export const SILENT_MS = 30_000

let open: Workshop | null = null
let lastId = 0
/** Each time it was too short it is twice as long, or a machine that only takes its time would never have anything. */
let patience = SILENT_MS

/** Ends a worker and tells everybody who waits for it. */
function close(shop: Workshop, why: string) {
  const waiting = [...shop.waiting.values()]
  shop.waiting.clear()
  for (const { reject } of waiting) reject(new Error(why))
  retire(shop)
}

/** A page that was put to sleep wakes with every timer due at once, and its worker has slept as long. So the wait only counts if it ended on time. */
function listen(shop: Workshop) {
  const due = performance.now() + patience
  clearTimeout(shop.silence)
  shop.silence = shop.waiting.size === 0 ? undefined : setTimeout(() => {
    if (performance.now() > due + patience / 10) return listen(shop)
    patience *= 2
    close(shop, 'The worker went silent.')
  }, patience)
}

/** Takes no more orders, and closes once those in hand are done. */
function retire(shop: Workshop) {
  if (open === shop) open = null
  if (shop.waiting.size > 0) return
  clearTimeout(shop.silence)
  shop.worker.terminate()
}

function start(): Workshop {
  const shop: Workshop = { worker: new Worker(new URL('./dreamWorker.ts', import.meta.url), { type: 'module' }), waiting: new Map() }
  shop.worker.addEventListener('message', ({ data: { id, made } }: MessageEvent<Delivery>) => {
    const order = shop.waiting.get(id)
    shop.waiting.delete(id)
    listen(shop)
    if (made) order?.resolve(made)
    else order?.reject(new Error('It could not be downloaded.'))
    // a browser may remember that a file failed to load, so the next try needs a worker that has never asked for it
    if (!made || open !== shop) retire(shop)
  })
  shop.worker.addEventListener('error', () => close(shop, 'The worker stopped.'))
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
      if (shop.waiting.size === 0) listen(shop)
      send({ id, wanted: null })
      reject(new Error('Nobody wants it any more.'))
      if (open !== shop) retire(shop)
    }
    const settled = () => unwanted?.removeEventListener('abort', drop) // what is made is kept, and need not keep this too
    shop.waiting.set(id, { resolve: (made) => { settled(); resolve(made) }, reject: (reason) => { settled(); reject(reason) } })
    if (shop.waiting.size === 1) listen(shop)
    send({ id, wanted })
    unwanted?.addEventListener('abort', drop, { once: true })
  })
}

export const sculpt = async (dreamId: SculptureId, detail: Detail, unwanted: AbortSignal): Promise<ModelGeometry> =>
  unpack(await order({ dreamId, detail }, unwanted) as PackedModel)

export const furnish = async (rooms: Making, part: Part, unwanted?: AbortSignal): Promise<RoomsGeometry> => unpackRooms(await order({ rooms, part }, unwanted) as PackedRooms)

export const layCauseways = async (causeways: Fineness): Promise<Causeways> => unpackCauseways(await order({ causeways }) as PackedCauseways)
