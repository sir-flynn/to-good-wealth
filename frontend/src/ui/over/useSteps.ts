import { useEffect, useState } from 'react'

/** Goes up by itself while a page is in view, from nothing for each page. With `still` it is all there at once. */
export function useSteps(at: number, { most, each }: { most: number; each: number }, still: boolean): number {
  const [reached, setReached] = useState({ at, step: 0 })
  const step = reached.at === at ? reached.step : 0
  useEffect(() => {
    if (still || step >= most) return
    const timer = setTimeout(() => setReached({ at, step: step + 1 }), each)
    return () => clearTimeout(timer)
  }, [at, step, most, each, still])
  return still ? most : step
}
