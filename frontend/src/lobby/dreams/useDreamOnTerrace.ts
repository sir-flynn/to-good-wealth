import { useEffect } from 'react'
import type { DreamId } from '../../net/protocol'
import { useBoard, view } from '../../scene/store'
import { useAway } from '../../scene/world/away'
import { useSceneInView } from '../../ui/useLayout'

/** Long enough that a run of quick choices only sculpts the last. */
const PAUSE_MS = 200

/** Shows the dream being chosen on the terrace. On a phone the panels hide the scene until they are folded away, so the picture has to do. */
export function useDreamOnTerrace(dreamId: DreamId, settled: boolean) {
  const beside = useSceneInView()
  const alone = useBoard((board) => board.alone)
  const away = useAway((world) => world.folded) // they come back to the dream that they set off from
  const inView = (beside || alone) && !away
  useEffect(() => {
    if (!inView) return
    const timer = window.setTimeout(() => view(dreamId, settled), PAUSE_MS)
    return () => window.clearTimeout(timer)
  }, [inView, dreamId, settled])
  useEffect(() => (inView ? () => view(null) : undefined), [inView])
}
