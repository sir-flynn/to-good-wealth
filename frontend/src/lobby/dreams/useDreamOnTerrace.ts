import { useEffect } from 'react'
import type { DreamId } from '../../net/protocol'
import { view } from '../../scene/store'
import { useSceneInView } from '../../ui/useLayout'

/** Long enough that a run of quick choices only sculpts the last. */
const PAUSE_MS = 200

/** Shows the dream being chosen on the terrace. On a phone the panels hide the scene, so the picture has to do. */
export function useDreamOnTerrace(dreamId: DreamId, settled: boolean) {
  const inView = useSceneInView()
  useEffect(() => {
    if (!inView) return
    const timer = window.setTimeout(() => view(dreamId, settled), PAUSE_MS)
    return () => window.clearTimeout(timer)
  }, [inView, dreamId, settled])
  useEffect(() => (inView ? () => view(null) : undefined), [inView])
}
