import { useEffect, useState } from 'react'

const SHOWN_FOR = 20

/** Whole seconds left, only in the last twenty; otherwise null. */
export function useCountdown(deadline: number): number | null {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!deadline) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [deadline])

  if (!deadline) return null
  const left = Math.ceil((deadline - now) / 1000)
  return left > 0 && left <= SHOWN_FOR ? left : null
}
