import { type RefObject, useEffect, useRef } from 'react'
import type { Player, Roll } from '../../net/protocol'
import { useSettings } from '../../settings/store'
import type { Spot } from '../spaces'
import { arrived, departed, removed, thrownInstantly } from '../store'
import { DICE_MS } from '../timing'
import { type Leg, legDuration, planRoute } from './travel'

export interface Stage { duration: number; leg: Leg | null }

export interface Journey {
  /** Where the piece last came to rest. */
  rest: Spot
  /** Where it will be once every stage is done. */
  bound: Spot
  stages: Stage[]
  /** Milliseconds into the first stage. */
  elapsed: number
}

const BACKLOG = 6

/** Turns new positions from the server into stages for the frame loop: wait for the dice, cross between rings, walk. */
export function useJourney({ id, ring, pos }: Player, roll: Roll | null): RefObject<Journey> {
  const journey = useRef<Journey>({ rest: { ring, pos }, bound: { ring, pos }, stages: [], elapsed: 0 })
  const rolled = roll?.playerId === id ? roll.seq : 0
  const seen = useRef(rolled)

  useEffect(() => {
    arrived(id, journey.current.rest)
    return () => removed(id)
  }, [id])

  useEffect(() => {
    const now = journey.current
    const to: Spot = { ring, pos }
    const legs = planRoute(now.bound, to)
    const thrown = rolled !== 0 && rolled !== seen.current
    seen.current = rolled
    if (!legs.length && now.bound.ring === ring && now.bound.pos === pos) return
    now.bound = to
    // a tab that was hidden catches up at once instead of replaying every turn it missed
    if (!legs.length || now.stages.length >= BACKLOG || useSettings.getState().reducedMotion) {
      Object.assign(now, { rest: to, stages: [], elapsed: 0 })
      arrived(id, to)
      if (thrown) thrownInstantly(id)
      return
    }
    if (thrown) now.stages.push({ duration: DICE_MS, leg: null })
    now.stages.push(...legs.map(leg => ({ duration: legDuration(leg), leg })))
    departed(id)
  }, [id, ring, pos, rolled])

  return journey
}
