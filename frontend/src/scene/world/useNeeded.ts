import { useEffect, useState } from 'react'
import { useGame } from '../../net/store'
import { director } from '../camera/director'
import { useAway } from './away'
import { callHome, turnLeft } from './when'

const LOOK_MS = 500

/** Keeps the director told of whether the table needs this player, and says so too. */
export function useNeeded(): boolean {
  const [needed, setNeeded] = useState(false)
  useEffect(() => {
    let left: number | null = null // the turn of their own that they set off on
    const look = () => {
      const { state, myId } = useGame.getState()
      const away = useAway.getState().folded
      if (!away) left = state && myId ? turnLeft(state, myId) : null
      const now = callHome(state, myId, Date.now(), left) !== null
      setNeeded(now)
      if (now && away) useAway.setState({ quick: true }) // on the way home already, perhaps, but not fast enough
      director.setNeeded(now)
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
