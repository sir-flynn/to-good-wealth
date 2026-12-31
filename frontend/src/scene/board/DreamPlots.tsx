import { useShallow } from 'zustand/shallow'
import { MooredAqualot, DreamModel, House } from '../../models'
import type { SculptureId } from '../../models/dreams/load/loadDream'
import { useGame, useMe } from '../../net/store'
import { AQUALOT, DREAM_PLOTS, HOUSE_POSITION, HOUSE_SCALE, standingOn } from '../layout'
import { AT_SEA, seatsIn, withViewed } from '../seats'
import { useBoard } from '../store'
import { useLamps } from '../useLamps'

const STANDING = DREAM_PLOTS.map(plot => (sculpture: SculptureId | null) => standingOn(plot, sculpture))

/** The house beside the board, Aqualot at anchor beyond it, and the six dreams in play out on the water. */
export function DreamPlots() {
  const mine = useMe()?.dreamId
  const lamps = useLamps()
  const viewing = useBoard(s => s.viewing)
  const seats = useGame(useShallow(s => seatsIn(s.state)))
  const shown = withViewed(seats, viewing)
  const wanted = viewing?.dreamId ?? mine
  const atSea = viewing?.dreamId === AT_SEA
  return (
    <>
      <group position={HOUSE_POSITION} scale={HOUSE_SCALE}><House lamps={lamps} /></group>
      <group position={AQUALOT.position} rotation-y={AQUALOT.rotation} scale={AQUALOT.scale}>
        <MooredAqualot near={atSea} highlighted={wanted === AT_SEA} lamps={lamps} />
      </group>
      {DREAM_PLOTS.map((_, i) => (
        <DreamModel
          key={i}
          sculpture={shown[i] === AT_SEA ? 'aqualot-berth' : shown[i]}
          standing={STANDING[i]}
          near={viewing?.plot === i && !atSea}
          highlighted={shown[i] !== null && shown[i] === wanted}
          lamps={lamps}
        />
      ))}
    </>
  )
}
