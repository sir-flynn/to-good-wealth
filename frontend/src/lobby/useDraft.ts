import { useCallback, useEffect, useRef, useState } from 'react'
import { createPace } from './pace'

/** If the server has not agreed by now, it refused: show what it says instead. */
const GIVE_UP_MS = 3_000

const held = new Set<() => void>()

/** Sends on any choice still being held back, so that starting the game cannot overtake it. */
export const sendHeldChoices = () => held.forEach((send) => send())

/** Shows a choice at once, sends it on, and settles on whatever the server confirms. */
export function useDraft<Value extends string>(confirmed: Value, onChoose: (value: Value) => void) {
  const [draft, setDraft] = useState<Value | null>(null)
  const send = useRef(onChoose)
  const queued = useRef<Value | null>(null)
  const timer = useRef(0)
  const [pace] = useState(createPace)

  useEffect(() => { send.current = onChoose }, [onChoose])

  const flush = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = 0
    if (queued.current === null) return
    send.current(queued.current)
    queued.current = null
    timer.current = window.setTimeout(flush, pace(Date.now()))
  }, [pace])

  // leaving the picker must not lose the last tap
  useEffect(() => {
    held.add(flush)
    return () => {
      held.delete(flush)
      flush()
      window.clearTimeout(timer.current)
      timer.current = 0
    }
  }, [flush])

  useEffect(() => {
    if (draft === null) return
    const giveUp = window.setTimeout(() => setDraft(null), draft === confirmed ? 0 : GIVE_UP_MS)
    return () => window.clearTimeout(giveUp)
  }, [draft, confirmed])

  const choose = useCallback((value: Value) => {
    setDraft(value)
    queued.current = value
    if (!timer.current) flush()
  }, [flush])

  return { shown: draft ?? confirmed, choose }
}
