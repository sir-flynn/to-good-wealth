import { useSyncExternalStore } from 'react'
import { getEnvironment } from '../environment/useEnvironment'

const POLL_MS = 400
const STEPS = 10

const lamps = () => Math.round(getEnvironment().lamps * STEPS) / STEPS

function subscribe(changed: () => void) {
  const timer = setInterval(changed, POLL_MS)
  return () => clearInterval(timer)
}

/** The lamps in coarse steps, so the models render again only a few times at dusk and dawn; they ease between steps themselves. */
export const useLamps = () => useSyncExternalStore(subscribe, lamps)
