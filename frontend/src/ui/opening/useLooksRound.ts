import { useEffect, useRef } from 'react'
import type { GameState } from '../../net/protocol'
import { director } from '../../scene/camera/director'
import { useSettings } from '../../settings/store'

/** How long the whole bay is shown as a game begins. */
const OPENING_S = 4
const bay = { kind: 'board', view: 'wide' } as const

/** Shows the whole bay when nothing is asked of anybody: as a game begins, and for as long as it is paused. A hand or a throw ends it. */
export function useLooksRound({ phase, turnNo, pause }: GameState) {
  const begins = useRef(turnNo <= 1 && phase === 'roll' && !useSettings.getState().reducedMotion)
  useEffect(() => {
    if (!begins.current) return
    begins.current = false
    director.ask(bay, 'mine', OPENING_S)
  }, [])

  const paused = Boolean(pause?.on)
  useEffect(() => {
    if (!paused) return
    const visit = director.ask(bay, 'mine')
    return () => visit.end()
  }, [paused])
}
