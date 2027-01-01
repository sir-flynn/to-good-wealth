import { useMemo } from 'react'
import { useBoard } from '../../scene/store'
import { useQuality } from '../../settings/quality'
import { modelGeometry } from '../sculpt/model'
import { Sculpted } from '../Sculpture'
import { useWaterTime } from '../useWaterTime'
import { buildHouse } from './build'
import { LampSpill } from './LampSpill'
import { Rooms } from './rooms/Rooms'

/**
 * The main house: its building is made with the board, and everything in it and on its terraces comes just after. Its terrace edge runs along z = 0 with the building behind it, x from -6.6 to 6.6 and the water at y = 0;
 * the approved picture places it at (-0.6, 0, -6.75).
 */
export function House({ lamps }: { lamps: number }) {
  const { detail } = useQuality()
  const near = useBoard((s) => s.house)
  const geometry = useMemo(() => modelGeometry('house', detail, buildHouse), [detail])
  useWaterTime()
  return (
    <group>
      <Sculpted geometry={geometry} detail={detail} lamps={lamps} grain={1} glass="walls" />
      <Rooms house={geometry} near={near} />
      {detail === 'high' && <LampSpill lamps={lamps} />}
    </group>
  )
}
