import there from 'virtual:world-there'
import { drawsInSoftware } from '../../settings/device'
import { useSettings } from '../../settings/store'
import { useMissing } from '../../spare'
import { savesData, type Way, wayFor } from './allowed'
import { useAway } from './away'
import { STILLS } from './stills'

/** Whether this build has any maps. Without them there is nothing to choose, to say or to ask for. */
export const HAS_WORLD = there.fine || there.light

/** What the code of the world is called among the things that are missing. */
export const WORLD = 'world'

let software: boolean | null = null
/** Asked once, because it takes a canvas to find out. */
export const drawnByProcessor = () => (software ??= drawsInSoftware())

/** How this player can see the world just now. */
export function useWay(): Way {
  const reducedMotion = useSettings(s => s.reducedMotion)
  const refused = useSettings(s => !s.world)
  const slowly = useAway(s => s.slowly)
  const lost = useAway(s => s.lost)
  const missing = useMissing(({ parts }) => parts.some(({ what }) => what === WORLD)) // and the stills do until it is there
  if (!HAS_WORLD || refused) return 'none'
  return wayFor({ there: HAS_WORLD, refused, reducedMotion, savesData: savesData(), software: drawnByProcessor(), slowly, lost: lost || missing })
}

/** Whether there is somewhere to go, a picture to show, or a choice to be made, for somebody who presses the globe. */
export function useDoor(): boolean {
  const way = useWay()
  const somewhere = useAway(s => s.destinations.length > 0)
  const away = useAway(s => s.place !== null)
  return !away && (way === 'still' ? STILLS.length > 0 : way === 'ask' || somewhere)
}

/** Whether the page may have anything to say about the world. It looks out for moments from the beginning, before there is anywhere to go. */
export function useWorldly(): boolean {
  const way = useWay()
  const away = useAway(s => s.place !== null)
  return away || way !== 'none'
}
