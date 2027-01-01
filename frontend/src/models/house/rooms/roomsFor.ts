import { furnish } from '../../dreams/load/workshop'
import type { Preset } from '../../../settings/quality'
import type { RoomsGeometry } from './build'
import type { Making, Part } from './setting'

const MAKINGS: Record<Preset['fire'], Making> = { glow: 'plain', sheets: 'soft', lively: 'fine', deep: 'fine' }
/** The levels differ in their fires, and the rooms go by the same steps. */
export const makingOf = ({ fire }: Pick<Preset, 'fire'>): Making => MAKINGS[fire]

interface Kept { making: Making; rooms: Promise<RoomsGeometry>; ready: boolean; unwanted?: AbortSignal }
const kept = new Map<Part, Kept>()

/**
 * The rooms of the house, made away from the page. Those last asked for are kept, so that coming back to the glass costs nothing; another level
 * takes their place, as several megabytes are too much to keep for each. What is not ready is given up once `unwanted` says so.
 */
export function roomsFor(making: Making, part: Part, unwanted?: AbortSignal): Promise<RoomsGeometry> {
  const last = kept.get(part)
  if (last?.making === making && (last.ready || !last.unwanted?.aborted)) return last.rooms
  const next: Kept = { making, rooms: furnish(making, part, unwanted), ready: false, unwanted }
  next.rooms.then(() => { next.ready = true }, () => { if (kept.get(part) === next) kept.delete(part) }) // the next to ask tries again
  kept.set(part, next)
  return next.rooms
}
