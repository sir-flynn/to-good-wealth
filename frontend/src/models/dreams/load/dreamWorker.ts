import type { Fineness } from '../../../scene/board/mason'
import type { PackedCauseways } from '../../../scene/board/packedCauseways'
import type { Detail } from '../../materials/solid'
import type { PackedRooms } from '../../house/rooms/packedRooms'
import type { Making, Part } from '../../house/rooms/setting'
import { buildModel } from '../../sculpt/model'
import { createBench, type Work } from './bench'
import { loadDream, type SculptureId } from './loadDream'
import { buffersOf, pack, type PackedModel } from './packed'

export type Wanted = { dreamId: SculptureId; detail: Detail } | { causeways: Fineness } | { rooms: Making; part: Part }
/** Nothing is wanted once somebody has changed their mind. */
export interface Order { id: number; wanted: Wanted | null }
/** Nothing was made when its files could not be downloaded. */
export interface Delivery { id: number; made: PackedModel | PackedCauseways | PackedRooms | null }

const deliver = (delivery: Delivery, transfer: ArrayBuffer[] = []) => self.postMessage(delivery, { transfer })

/** Fetches what it takes to make something, and returns how to make it. Most of it comes with the first that is made, not with the board. */
async function prepare(id: number, wanted: Wanted): Promise<Work> {
  if ('causeways' in wanted) {
    const [{ buildCauseways }, { packCauseways }] = await Promise.all([import('../../../scene/board/buildCauseways'), import('../../../scene/board/packedCauseways')])
    return () => {
      const { made, buffers } = packCauseways(buildCauseways(wanted.causeways))
      deliver({ id, made }, buffers)
    }
  }
  if ('rooms' in wanted) {
    const [{ roomsInPieces }, { packRooms }] = await Promise.all([import('../../house/rooms/build'), import('../../house/rooms/packedRooms')])
    return function* () {
      const made = packRooms(yield* roomsInPieces(wanted.rooms, wanted.part))
      deliver({ id, made }, buffersOf(made.inside, made.outside, made.glass))
    }
  }
  const { dreamId, detail } = wanted
  const [builder, { withShore }] = await Promise.all([loadDream(dreamId), import('../shore/withShore')])
  return () => {
    const made = pack(buildModel(withShore(dreamId, builder), detail))
    deliver({ id, made }, buffersOf(made.solid, made.glass))
  }
}

const bench = createBench()

/** Sculpting a dream or laying the causeways takes long enough to drop frames, so it happens here, away from the page. */
self.addEventListener('message', async ({ data: { id, wanted } }: MessageEvent<Order>) => {
  if (!wanted) return bench.drop(id)
  try {
    await bench.take(id, prepare(id, wanted))
  } catch (error) {
    console.warn(`Could not make ${'causeways' in wanted ? 'the causeways' : 'rooms' in wanted ? 'the rooms of the house' : wanted.dreamId}.`, error)
    deliver({ id, made: null })
  }
})
