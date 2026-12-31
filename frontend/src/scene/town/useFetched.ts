import { type FC, useEffect, useState } from 'react'
import { giveUp, useGuide } from './guide'

/**
 * A part of the towns that is fetched by itself, or null until it is there. If it cannot be had the game goes on without it, and it is asked for
 * again whenever somebody would like to see a town. `lazy` would remember the failure for good. `fetchIt` has to stay the same function.
 */
export function useFetched<Props = object>(fetchIt: () => Promise<FC<Props>>, wanted: boolean): FC<Props> | null {
  const [had, setHad] = useState<{ Part: FC<Props> } | null>(null)
  const asks = useGuide((s) => s.asks)
  useEffect(() => {
    if (had || !wanted) return
    let current = true
    fetchIt().then((Part) => { if (current) setHad({ Part }) }, (error) => {
      if (!current) return
      console.error('A part of the towns could not be fetched.', error)
      giveUp()
    })
    return () => { current = false }
  }, [fetchIt, had, wanted, asks])
  return had?.Part ?? null
}
