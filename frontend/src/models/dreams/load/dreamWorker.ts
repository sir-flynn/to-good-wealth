import type { Detail } from '../../materials/solid'
import { buildModel } from '../../sculpt/model'
import { withShore } from '../shore/withShore'
import { loadDream, type SculptureId } from './loadDream'
import { buffersOf, pack, type PackedModel } from './packed'

export interface Order { id: number; dreamId: SculptureId; detail: Detail }
/** The model is null when the dream's sculpture could not be downloaded. */
export interface Delivery { id: number; model: PackedModel | null }

const deliver = (delivery: Delivery, transfer: ArrayBuffer[] = []) => self.postMessage(delivery, { transfer })

/** Sculpting a dream takes long enough to drop frames, so it happens here, away from the page. */
self.addEventListener('message', async ({ data: { id, dreamId, detail } }: MessageEvent<Order>) => {
  try {
    const model = pack(buildModel(withShore(dreamId, await loadDream(dreamId)), detail))
    deliver({ id, model }, buffersOf(model))
  } catch (error) {
    console.warn(`Could not sculpt ${dreamId}.`, error)
    deliver({ id, model: null })
  }
})
