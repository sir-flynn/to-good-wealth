import { useShallow } from 'zustand/shallow'
import { DreamModel, House } from '../../models'
import { useGame, useMe } from '../../net/store'
import { DREAM_PLOTS, HOUSE_POSITION, HOUSE_SCALE, PLOT_SCALE, YACHT } from '../layout'
import { seatsIn, withViewed } from '../seats'
import { useBoard } from '../store'
import { useLamps } from '../useLamps'
import { MooredYacht } from './MooredYacht'

/** The house beside the board, a yacht at anchor beyond it, and the six dreams in play out on the water. */
export function DreamPlots() {
  const mine = useMe()?.dreamId
  const lamps = useLamps()
  const viewing = useBoard(s => s.viewing)
  const seats = useGame(useShallow(s => seatsIn(s.state)))
  const shown = withViewed(seats, viewing)
  const wanted = viewing?.dreamId ?? mine
  return (
    <>
      <group position={HOUSE_POSITION} scale={HOUSE_SCALE}><House lamps={lamps} /></group>
      <group position={YACHT.position} rotation-y={YACHT.rotation} scale={YACHT.scale}><MooredYacht lamps={lamps} /></group>
      {DREAM_PLOTS.map(({ position, rotation }, i) => (
        <group key={i} position={position} rotation-y={rotation} scale={PLOT_SCALE}>
          <DreamModel dreamId={shown[i]} near={viewing?.plot === i} highlighted={shown[i] !== null && shown[i] === wanted} lamps={lamps} />
        </group>
      ))}
    </>
  )
}
