import { useEffect } from 'react'
import { useGame } from '../../net/store'
import { heed, useAway } from './away'
import { callHome, turnLeft } from './when'

const LOOK_MS = 500

/** Keeps the camera and the page told of whether this player has to be at the table. */
export function useNeeded() {
  useEffect(() => {
    let left: number | null = null // the turn of their own that they asked to go or set off on
    const look = () => {
      const { state, myId, status } = useGame.getState()
      const { folded, getting } = useAway.getState()
      const away = folded || getting !== null // a turn that comes while a place is made ready keeps them here
      if (!away) left = state && myId ? turnLeft(state, myId) : null
      const now = state && status !== 'open' ? 'cut off' : callHome(state, myId, Date.now(), left) && 'table'
      heed(now) // which brings them home at once, also when they are on the way already
    }
    look()
    const timer = setInterval(look, LOOK_MS)
    const stop = useGame.subscribe(look)
    return () => {
      clearInterval(timer)
      stop()
      heed(null)
    }
  }, [])
}
