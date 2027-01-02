import { useEffect } from 'react'
import type { DreamId } from '../../net/protocol'
import { useBoard, view } from '../../scene/store'
import { useAway } from '../../scene/world/away'

/** Shows the chosen dream on the terrace while the papers are folded away. Before that they cover it, and its picture has to do. */
export function useDreamOnTerrace(dreamId: DreamId, settled: boolean) {
  const alone = useBoard((board) => board.alone)
  const away = useAway((world) => world.folded) // they come back to the dream that they set off from
  const inView = alone && !away
  useEffect(() => { if (inView) view(dreamId, settled) }, [inView, dreamId, settled])
  useEffect(() => (inView ? () => view(null) : undefined), [inView])
}
