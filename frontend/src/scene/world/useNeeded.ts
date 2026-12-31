import { useEffect, useState } from 'react'
import { useGame } from '../../net/store'
import { director } from '../camera/director'
import { isNeeded } from './needed'

const LOOK_MS = 500

/** Keeps the director told of whether the table needs this player, and says so too. */
export function useNeeded(): boolean {
  const [needed, setNeeded] = useState(false)
  useEffect(() => {
    const look = () => {
      const { state, myId } = useGame.getState()
      const now = isNeeded(state, myId, Date.now())
      setNeeded(now)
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
