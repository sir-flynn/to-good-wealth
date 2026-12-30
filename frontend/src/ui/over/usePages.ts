import { useEffect, useState } from 'react'
import { useSettings } from '../../settings/store'

/**
 * Turns pages by themselves, each after its own time, until the last is over. Somebody who goes back wants longer, so from then on, or with
 * reduced motion, a page stays until they turn it.
 */
export function usePages(times: number[], onDone: () => void) {
  const still = useSettings((s) => s.reducedMotion)
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  const waits = still || held
  const last = at >= times.length - 1
  const next = () => (last ? onDone() : setAt(at + 1))
  const back = () => {
    setHeld(true)
    setAt(Math.max(0, at - 1))
  }

  useEffect(() => {
    if (waits) return
    const timer = setTimeout(() => (last ? onDone() : setAt(at + 1)), times[at] ?? 0)
    return () => clearTimeout(timer)
  }, [waits, at, last, onDone, times])

  return { at, last, waits, still, next, back }
}
