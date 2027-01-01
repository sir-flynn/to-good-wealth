import { useCallback, useEffect, useRef, useState } from 'react'
import { useGame } from '../../net/store'
import type { GameAction } from '../../net/protocol'

const GIVE_UP_MS = 4000
const DOUBLE_TAP_MS = 450

export interface ActionSender { act: (action: GameAction) => void; busy: boolean }

/**
 * Sends a move and holds the controls until the server answers. The second half of a double tap would otherwise land on
 * whatever has just taken the first button's place, so presses straight after an answer are ignored. An answer says which
 * card it is for, as it is drawn, so that it is never taken for the answer to one that came meanwhile.
 */
export function useAction(card?: string): ActionSender {
  const send = useGame((s) => s.send)
  const clearError = useGame((s) => s.clearError)
  const refusing = useGame((s) => s.status !== 'open' || Boolean(s.state?.pause?.on)) // or nothing would be accepted
  const [busy, setBusy] = useState(false)
  const readyAt = useRef(0)

  useEffect(() => {
    if (!busy) return
    const release = () => {
      readyAt.current = performance.now() + DOUBLE_TAP_MS
      setBusy(false)
    }
    const timer = setTimeout(release, GIVE_UP_MS)
    const unsubscribe = useGame.subscribe((now, before) => {
      if (now.state !== before.state || (now.error && now.error !== before.error)) release()
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [busy])

  const act = useCallback(
    (action: GameAction) => {
      if (performance.now() < readyAt.current) return
      clearError() // so that being refused twice for the same reason still counts as an answer
      setBusy(true)
      send(action.type === 'answer' && card ? { ...action, card } : action)
    },
    [send, clearError, card],
  )
  return { act, busy: busy || refusing }
}
