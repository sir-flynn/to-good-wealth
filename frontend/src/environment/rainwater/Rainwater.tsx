import { useFrame } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { look } from '../atmosphere'
import { environmentSeed, getEnvironment } from '../useEnvironment'
import { groundWaterAt } from './groundWater'
import { setWaterGrade } from './waterGrade'
import { pourWater } from './waterUniforms'

const DRY = { film: 0, depth: 0 }
/** Just after the sky has been read, ahead of everything that draws with it. */
const AFTER_THE_SKY = -99

/** Keeps every wet surface up to the moment. */
export function Rainwater() {
  const { surface } = useQuality()
  // ahead of ShaderWarmth, which prepares the shaders of a new level
  useLayoutEffect(() => setWaterGrade(surface), [surface])
  useFrame(({ clock }) => {
    const { weather, reducedMotion } = useSettings.getState()
    const water = weather ? groundWaterAt(Date.now(), environmentSeed()) : DRY
    pourWater({ ...water, falling: reducedMotion ? 0 : look.rain, seconds: reducedMotion ? 0 : clock.elapsedTime, lamps: getEnvironment().lamps })
  }, AFTER_THE_SKY)
  return null
}
