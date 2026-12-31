import { director } from '../camera/director'
import { AT_HOME, useAway } from './away'

/** The sheet on an upright phone folds, and the camera is told of the room that leaves, before the globe is looked for. */
const FOLDS_MS = 400

/** Nobody is taken away from what they are reading or writing. */
export const isBusy = () => document.querySelector('dialog[open], input:focus, textarea:focus') !== null

const upright = () => matchMedia('(orientation: portrait)').matches

/** Sends this player to a place that is ready. `itself`: nobody asked for it, so it gives way to nearly everything. */
export async function setOff(placeId: string, itself = false) {
  const { folded, needed } = useAway.getState()
  if (folded || needed) return
  useAway.setState({ folded: true, itself, wish: null, choosing: false, coming: null, problem: null })
  if (upright()) await new Promise(resolve => setTimeout(resolve, FOLDS_MS))
  // whoever asked may have thought better of it, or have opened something meanwhile
  if (!isBusy() && (itself ? !director.busy : useAway.getState().getting?.id === placeId)) {
    const visit = director.ask({ kind: 'place', placeId }, itself ? 'mine' : 'asked')
    if (director.visit === visit) return
    visit.end() // something came up meanwhile, and a journey that waited would begin at a bad time
  }
  if (!useAway.getState().place) useAway.setState(AT_HOME)
}

/** Brings this player home, `quick` when they do not want to see the way. */
export function goHome(quick = false) {
  useAway.setState({ wish: quick ? 'hurry' : null })
  director.leave('place')
}
