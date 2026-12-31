import { useEffect, useState } from 'react'
import { useGame } from '../../net/store'
import { director } from '../camera/director'
import { useAway } from './away'
import { callHome, turnLeft } from './when'

/** `cut off`: the connection has gone, so their turn could come without their knowing. */
export type Needed = 'table' | 'cut off' | null

const LOOK_MS = 500

/** Keeps the director told of whether this player has to be at the table, and says why. */
export function useNeeded(): Needed {
  const [needed, setNeeded] = useState<Needed>(null)
  useEffect(() => {
    let left: number | null = null // the turn of their own that they set off on
    const look = () => {
      const { state, myId, status } = useGame.getState()
      const away = useAway.getState().folded
      if (!away) left = state && myId ? turnLeft(state, myId) : null
      const now = state && status !== 'open' ? 'cut off' : callHome(state, myId, Date.now(), left) && 'table'
      setNeeded(now)
      if (now && away) useAway.setState({ quick: true }) // on the way home already, perhaps, but not fast enough
      director.setNeeded(now !== null)
    }
    look()
    const timer = setInterval(look, LOOK_MS)
    const stop = useGame.subscribe(look)
    return () => {
      clearInterval(timer)
      stop()
      director.setNeeded(false)
    }
  }, [])
  return needed
}
