import { useEffect, useState } from 'react'

const STEP = 10 // seconds, so that the words hold still long enough to read
export const LONG_WAIT = 20

/** How long the same thing has been waited for, in tens of seconds, once that is long enough to wonder about. Otherwise null. */
export function useWaited(key: string): number | null {
  const [wait, setWait] = useState({ key, seconds: 0 })
  useEffect(() => {
    setWait({ key, seconds: 0 })
    const timer = setInterval(() => setWait((now) => ({ key, seconds: now.seconds + STEP })), STEP * 1000)
    return () => clearInterval(timer)
  }, [key])
  return wait.key === key && wait.seconds >= LONG_WAIT ? wait.seconds : null
}
