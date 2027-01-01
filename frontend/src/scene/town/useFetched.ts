import { type FC, useEffect, useState } from 'react'
import { keepAsking } from '../../spare'
import { giveUp, useGuide } from './guide'

/**
 * A part of the towns that is fetched by itself, or null until it is there. If it cannot be had the game goes on without it, and it is asked for
 * again, and at once whenever somebody would like to see a town. `lazy` would remember the failure for good. `fetchIt` has to stay the same function.
 */
export function useFetched<Props = object>(fetchIt: () => Promise<FC<Props>>, wanted: boolean): FC<Props> | null {
  const [had, setHad] = useState<{ Part: FC<Props> } | null>(null)
  const asks = useGuide((s) => s.asks)
  useEffect(() => {
    if (had || !wanted) return
    return keepAsking('towns', fetchIt, (Part) => setHad({ Part }), (error) => {
      console.error('A part of the towns could not be fetched.', error)
      giveUp()
    })
  }, [fetchIt, had, wanted, asks])
  return had?.Part ?? null
}
