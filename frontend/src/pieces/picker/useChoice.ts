import { useCallback, useEffect, useRef, useState } from 'react'
import { type Choice, remember, sameChoice } from './choice'

/** Quick runs through the grid by keyboard are sent as one message at most this often. */
const SEND_EVERY = 200
/** If the server has not agreed by now, it refused: show what it says instead. */
const GIVE_UP = 2500

/** Shows a choice at once, sends it on, and settles on whatever the server confirms. */
export function useChoice(confirmed: Choice, onChange: (piece: Choice['piece'], colour: string) => void) {
  const [draft, setDraft] = useState<Choice | null>(null)
  const send = useRef(onChange)
  const queued = useRef<Choice | null>(null)
  const timer = useRef(0)
  const { piece, colour } = confirmed

  useEffect(() => { send.current = onChange }, [onChange])

  const flush = useCallback(() => {
    timer.current = 0
    const next = queued.current
    if (!next) return
    queued.current = null
    send.current(next.piece, next.colour)
    timer.current = window.setTimeout(flush, SEND_EVERY)
  }, [])

  // Leaving the picker must not lose the last tap.
  useEffect(() => () => {
    window.clearTimeout(timer.current)
    flush()
    window.clearTimeout(timer.current)
    timer.current = 0
  }, [flush])

  useEffect(() => {
    if (!draft) return
    const settled = sameChoice(draft, { piece, colour })
    const id = window.setTimeout(() => setDraft(null), settled ? 0 : GIVE_UP)
    return () => window.clearTimeout(id)
  }, [draft, piece, colour])

  const shown = draft ?? confirmed
  const before = useRef(shown)
  before.current = shown

  const choose = useCallback((next: Choice) => {
    remember(next, before.current)
    setDraft(next)
    queued.current = next
    if (!timer.current) flush()
  }, [flush])

  return { shown, choose }
}
