import { useEffect, useState } from 'react'
import type { Roll } from '../../net/protocol'
import { rollMs } from '../../scene/timing'
import { useSettings } from '../../settings/store'

/** True while the latest roll is still carrying its piece round the board, so the card can wait for it. */
export function useMoving(roll: Roll | null): boolean {
  const reducedMotion = useSettings((s) => s.reducedMotion)
  const seq = roll?.seq ?? null
  const ms = roll ? rollMs(roll) : 0
  const [arrived, setArrived] = useState(seq)

  useEffect(() => {
    const timer = setTimeout(() => setArrived(seq), ms)
    return () => clearTimeout(timer)
  }, [seq, ms])

  return !reducedMotion && seq !== null && seq !== arrived
}
