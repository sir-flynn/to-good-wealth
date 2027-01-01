import { useEffect, useState } from 'react'
import { LAST_SECONDS } from '../turn/useCountdown'

/** Whether the last seconds of a deadline have begun, said once and not at every one of them. */
export function useLate(deadline: number): boolean {
  const [late, setLate] = useState(0)
  useEffect(() => {
    if (!deadline) return
    const timer = setTimeout(() => setLate(deadline), Math.max(0, deadline - Date.now() - LAST_SECONDS * 1000))
    return () => clearTimeout(timer)
  }, [deadline])
  return deadline > 0 && late === deadline
}
