import { useEffect } from 'react'
import { money } from '../../net/money'
import type { GameState, Space } from '../../net/protocol'
import { useGame } from '../../net/store'
import { BayLabels } from '../labels/BayLabels'
import { Label } from '../labels/Label'
import { tileOf } from '../layout'
import { isAwayAtDinner, useEvening } from '../skyDinner/evening'
import { tap, useBoard } from '../store'

const TAP_MS = 5000

function detail(space: Space, state: GameState, myId: string | null): string | null {
  if (space.kind === 'dream') return state.dreams.find(d => d.id === space.dreamId)?.location ?? null
  if (space.ownerId) {
    if (space.ownerId === myId) return 'Your stake'
    return `${state.players.find(p => p.id === space.ownerId)?.name ?? 'Someone'} holds the stake`
  }
  if (!space.price) return null
  return space.kind === 'venture' ? `Stake ${money(space.price)}` : `Visit ${money(space.price)}`
}

/** What is where: the name of the space under the pointer, or the last one tapped, and those of the bay while it is in view. None of it over a dinner. */
export const SpaceLabel = () => (useEvening(isAwayAtDinner) ? null : <><Pointed /><BayLabels /></>)

function Pointed() {
  const spot = useBoard(s => s.hovered ?? s.tapped)
  const tapped = useBoard(s => s.tapped)
  const state = useGame(s => s.state)
  const myId = useGame(s => s.myId)

  useEffect(() => {
    if (!tapped) return
    const timer = setTimeout(() => tap(null), TAP_MS)
    return () => clearTimeout(timer)
  }, [tapped])

  const space = spot && state?.[spot.ring][spot.pos]
  if (!space) return null
  const [x, y, z] = tileOf(spot.ring, spot.pos).position
  return <Label at={[x, y + 0.55, z]} title={space.place?.name ?? space.label} more={detail(space, state, myId)} />
}
