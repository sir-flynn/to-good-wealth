import { useEffect } from 'react'
import { PlaceMarker } from '../../models'
import { money } from '../../net/money'
import type { GameState, Space } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Label } from '../labels/Label'
import { tileOf } from '../layout'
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

/** The name of the space under the pointer, or the last one tapped, with a small sculpture for a real place unless a piece is standing there. */
export function SpaceLabel() {
  const spot = useBoard(s => s.hovered ?? s.tapped)
  const tapped = useBoard(s => s.tapped)
  const occupied = useBoard(s => Object.values(s.marked).some(({ ring, pos }) => ring === spot?.ring && pos === spot.pos))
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
  return (
    <>
      {space.place && !occupied && <group position={[x, y, z]} scale={1.3}><PlaceMarker category={space.place.category} /></group>}
      <Label at={[x, y + 0.55, z]} title={space.place?.name ?? space.label} more={detail(space, state, myId)} />
    </>
  )
}
