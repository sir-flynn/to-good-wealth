import { useFrame } from '@react-three/fiber'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { look } from '../atmosphere'
import { environmentSeed, getEnvironment } from '../useEnvironment'
import { groundWaterAt } from './groundWater'
import { pourWater } from './waterUniforms'

const DRY = { film: 0, depth: 0 }
/** Just after the sky has been read, ahead of everything that draws with it. */
const AFTER_THE_SKY = -99

/** Keeps every wet surface up to the moment. */
export function Rainwater() {
  const { surface } = useQuality()
  useFrame(({ clock }) => {
    const { weather, reducedMotion } = useSettings.getState()
    const water = weather ? groundWaterAt(Date.now(), environmentSeed()) : DRY
    pourWater({ ...water, falling: reducedMotion ? 0 : look.rain, seconds: reducedMotion ? 0 : clock.elapsedTime, surface, lamps: getEnvironment().lamps })
  }, AFTER_THE_SKY)
  return null
}
