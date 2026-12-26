import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { RenderScale } from './renderScale'
import { useSettings } from './store'

// Outlives any one stay on Low, so coming back to it resumes at the scale that worked.
const scale = new RenderScale()

/** Mounted inside the Canvas: on Low, whether chosen or automatic, lowers the resolution if frames are still slow. */
export function LowResolution() {
  const low = useSettings((s) => s.drawnQuality === 'low')
  return low ? <Watch /> : null
}

function Watch() {
  const last = useRef(0)

  useEffect(() => {
    useSettings.setState({ renderScale: scale.value })
    return () => { useSettings.setState({ renderScale: 1 }) }
  }, [])

  useFrame(() => {
    const now = performance.now()
    const delta = last.current ? now - last.current : 0
    last.current = now
    if (!document.hidden && scale.frame(delta)) useSettings.setState({ renderScale: scale.value })
  })

  return null
}
