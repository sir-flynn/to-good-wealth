import { useEffect, useRef } from 'react'
import type { DreamId } from '../../net/protocol'
import { callOff, lookAt, useBoard } from '../../scene/store'

/** A button that leads to a dream on the board and back: what it says, and what a press does. `onGone` is for when the camera has set off, which may be a while after the press. */
export function useLook(dreamId: DreamId, words: string, onGone?: () => void) {
  const looking = useBoard((board) => board.viewing?.dreamId === dreamId)
  const coming = useBoard((board) => board.coming === dreamId)
  const waits = useRef(false)
  const gone = useRef(onGone)
  gone.current = onGone
  useEffect(() => {
    if (coming || !waits.current) return
    waits.current = false
    if (looking) gone.current?.() // and not if they have thought better of it
  }, [coming, looking])
  useEffect(() => () => { if (waits.current && gone.current) callOff() }, []) // a sheet that goes by itself once the camera sets off was put away by somebody who thought better of it
  return {
    coming,
    words: coming ? 'The model is coming' : looking ? 'Back to the board' : words,
    press() {
      lookAt(dreamId)
      if (coming) return
      waits.current = useBoard.getState().coming === dreamId
      if (!waits.current) gone.current?.()
    },
  }
}
