import { useEffect } from 'react'
import { useBoard } from '../scene/store'

const TICK_MS = 50
const LONGEST_MS = 250 // a tab in the background is not catching up
const PATIENCE_MS = 20_000 // for the board to be drawn, on a slow line, while the page says that it is on its way

/** Moves the reel on in real time while there is somebody to watch it, and something to see. */
export function useClock(tick: (ms: number) => void, paused: boolean) {
  useEffect(() => {
    if (paused) return
    const start = performance.now()
    let last = start
    const timer = setInterval(() => {
      const now = performance.now()
      const ms = Math.min(LONGEST_MS, now - last)
      last = now
      const coming = useBoard.getState().picture === 'loading' && now - start < PATIENCE_MS
      if (!document.hidden && !coming && !document.querySelector('dialog[open]')) tick(ms)
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [tick, paused])
}
