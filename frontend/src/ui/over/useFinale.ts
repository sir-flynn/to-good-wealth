import { useCallback, useState } from 'react'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'

/**
 * Whether this page is showing how the game ended. Only a page that was there for the end is, so somebody who comes back to it goes straight
 * to the results. Once begun it plays through, even if the table has stopped waiting for it.
 */
export function useFinale({ result }: GameState, myId: string) {
  const [showing, setShowing] = useState(() => Boolean(result?.watching?.includes(myId)))
  const send = useGame((s) => s.send)
  const finish = useCallback(() => {
    setShowing(false)
    send({ type: 'watched' })
  }, [send])
  return { showing, finish }
}
