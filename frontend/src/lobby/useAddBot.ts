import { useEffect, useRef } from 'react'
import { useGame } from '../net/store'

const PATIENCE_MS = 3_000 // with no answer by then, they may ask again

/** Asks for one bot at a time: until the server has answered, another press is the same one. */
export function useAddBot(players: number) {
  const send = useGame((game) => game.send)
  const asked = useRef(-Infinity)
  useEffect(() => { asked.current = -Infinity }, [players])
  return () => {
    if (performance.now() - asked.current < PATIENCE_MS) return
    asked.current = performance.now()
    send({ type: 'addBot' })
  }
}
