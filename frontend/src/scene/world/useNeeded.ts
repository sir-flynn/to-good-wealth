import { useEffect } from 'react'
import { useGame } from '../../net/store'
import { heed } from './away'
import { isNeeded } from './needed'

const LOOK_MS = 500

/** Keeps the camera and the page told of whether the table needs this player. */
export function useNeeded() {
  useEffect(() => {
    const look = () => {
      const { state, myId } = useGame.getState()
      heed(isNeeded(state, myId, Date.now()))
    }
    look()
    const timer = setInterval(look, LOOK_MS)
    const stop = useGame.subscribe(look)
    return () => {
      clearInterval(timer)
      stop()
      heed(false)
    }
  }, [])
}
