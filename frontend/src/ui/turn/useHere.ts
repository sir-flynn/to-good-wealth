import { useEffect } from 'react'
import { useGame } from '../../net/store'

const PRESSES = ['pointerup', 'pointercancel', 'keydown', 'click'] as const // the end of a press, as what it was on moves up once the note has gone
const AGAIN_MS = 1000 // one press is several of those, and an answer takes a moment

/** While somebody is played for because they sat still, tells the server of their first press, wherever it lands. */
export function useHere(still: boolean) {
  const send = useGame((game) => game.send)
  useEffect(() => {
    if (!still) return
    let sent = -Infinity
    const here = () => {
      if (performance.now() - sent < AGAIN_MS) return
      sent = performance.now()
      send({ type: 'here' })
    }
    for (const press of PRESSES) addEventListener(press, here, true)
    return () => { for (const press of PRESSES) removeEventListener(press, here, true) }
  }, [still, send])
}
