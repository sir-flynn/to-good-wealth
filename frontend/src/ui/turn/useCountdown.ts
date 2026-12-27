import { useEffect, useState } from 'react'

export const LAST_SECONDS = 20

/** Whole seconds left, only once there are few enough of them to matter; otherwise null. */
export function useCountdown(deadline: number, from = LAST_SECONDS): number | null {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!deadline) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [deadline])

  if (!deadline) return null
  const left = Math.ceil((deadline - now) / 1000)
  return left > 0 && left <= from ? left : null
}
