import { useFrame } from '@react-three/fiber'
import { useSettings } from '../settings/store'
import { waterTime } from './materials/solid'

/** Keeps pool water moving, unless the player prefers stillness. Safe to call from several models at once. */
export function useWaterTime(): void {
  const still = useSettings((settings) => settings.reducedMotion)
  useFrame(({ clock }) => {
    if (!still) waterTime.value = clock.elapsedTime
  })
}
