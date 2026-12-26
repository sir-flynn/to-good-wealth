import { useSettings } from '../settings/store'
import { updateAtmosphere } from './atmosphere'
import { flashAt } from './lightning'
import { environmentSeed, getEnvironment } from './useEnvironment'

const LONGEST_STEP = 0.1
const NO_FLASH = { strength: 0, azimuth: 0 }

/** Brings the look and its uniforms up to this moment. */
export function conduct(delta: number) {
  const { reducedMotion } = useSettings.getState()
  const moment = getEnvironment()
  const flash = reducedMotion ? NO_FLASH : flashAt(Date.now(), environmentSeed(), moment)
  updateAtmosphere(moment, flash, Math.min(delta, LONGEST_STEP) * (reducedMotion ? 0.25 : 1))
}
