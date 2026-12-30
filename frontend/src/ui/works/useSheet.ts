import { useRef, useState } from 'react'
import type { Holding } from '../../net/protocol'
import { useGame } from '../../net/store'
import { isSettled } from '../common/useUnfold'

/** Which of a player's things has its sheet open. One that has had to close stays closed, rather than coming back unasked next turn. */
export function useSheet(things: Holding[], allowed: boolean) {
  const clearError = useGame((game) => game.clearError)
  const [opened, setOpened] = useState<string | null>(null)
  const openedAt = useRef(0)
  const chosen = allowed ? things.find(({ id }) => id === opened) : undefined
  if (opened && !chosen) setOpened(null)
  return {
    chosen,
    show: (id: string) => {
      clearError() // an earlier refusal was about something else, and the sheet would say it again
      openedAt.current = performance.now()
      setOpened(id)
    },
    close: () => setOpened(null),
    /** Whether a press is too late to be the second half of the double tap that opened the sheet. */
    isSettled: () => isSettled(openedAt.current, performance.now()),
  }
}
