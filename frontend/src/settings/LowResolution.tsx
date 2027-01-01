import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { measured, whenJudgedAgain } from '../scene/pace/FrameTimes'
import { RenderScale } from './renderScale'
import { useSettings } from './store'

// Outlives any one stay on Low, so coming back to it resumes at the scale that worked.
const scale = new RenderScale()

/** Mounted inside the Canvas: on Low, whether chosen or automatic, lowers the resolution if frames are still slow. */
export function LowResolution() {
  const low = useSettings((s) => s.shownQuality === 'low')
  return low ? <Watch /> : null
}

function Watch() {
  useEffect(() => {
    useSettings.setState({ renderScale: scale.value })
    const stop = whenJudgedAgain(() => scale.pause())
    return () => {
      stop()
      useSettings.setState({ renderScale: 1 })
    }
  }, [])

  useFrame(() => {
    if (measured.ms && scale.frame(measured.ms)) useSettings.setState({ renderScale: scale.value })
  })

  return null
}
