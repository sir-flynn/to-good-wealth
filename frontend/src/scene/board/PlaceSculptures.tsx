import { PlaceMarker } from '../../models/markers/PlaceMarker'
import { useGame } from '../../net/store'
import { useBoard } from '../store'
import { landedAt, same, sculptureAt } from './besidePiece'

/** A small sculpture for a real place: of the space that is pointed at or was tapped, and of the one somebody has landed on, while their card is up. */
export function PlaceSculptures() {
  const state = useGame(s => s.state)
  const pointed = useBoard(s => s.hovered ?? s.tapped)
  const marked = useBoard(s => s.marked)
  const moving = useBoard(s => s.moving)
  const landed = landedAt(state, marked, moving)
  const spots = [landed, pointed && landed && same(pointed, landed) ? null : pointed]
  return spots.map(spot => {
    const place = spot && state?.[spot.ring][spot.pos]?.place
    if (!place) return null
    const pieces = Object.values(marked).filter(each => same(each, spot)).length
    return <group key={`${spot.ring} ${spot.pos}`} position={sculptureAt(spot, pieces)} scale={1.3}><PlaceMarker category={place.category} /></group>
  })
}
