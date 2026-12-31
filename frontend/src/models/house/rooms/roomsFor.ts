import { furnish } from '../../dreams/load/workshop'
import type { Preset } from '../../../settings/quality'
import type { RoomsGeometry } from './build'
import type { Making, Part } from './setting'

const MAKINGS: Record<Preset['fire'], Making> = { glow: 'plain', sheets: 'soft', lively: 'fine', deep: 'fine' }
/** The levels differ in their fires, and the rooms go by the same steps. */
export const makingOf = ({ fire }: Pick<Preset, 'fire'>): Making => MAKINGS[fire]

const made = new Map<string, Promise<RoomsGeometry>>()

/** The rooms of the house, made away from the page and kept, so that coming back to a level or to the glass costs nothing. */
export function roomsFor(making: Making, part: Part): Promise<RoomsGeometry> {
  const key = `${making} ${part}`
  let rooms = made.get(key)
  if (!rooms) {
    rooms = furnish(making, part)
    rooms.catch(() => made.delete(key)) // the next to ask tries again
    made.set(key, rooms)
  }
  return rooms
}
