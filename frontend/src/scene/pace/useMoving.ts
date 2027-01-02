import { useEffect, useMemo } from 'react'
import { whileMoving } from './leases'

/** Call what it returns in every frame, with whether this part is moving. */
export function useMoving(what: string): (moving: boolean) => void {
  const tell = useMemo(() => whileMoving(what), [what])
  useEffect(() => () => tell(false), [tell])
  return tell
}
