import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { look } from '../../environment/atmosphere'
import { getEnvironment } from '../../environment/useEnvironment'
import { useBoard } from '../../scene/store'
import { useQuality } from '../../settings/quality'
import { modelGeometry } from '../sculpt/model'
import { Sculpted } from '../Sculpture'
import { useWaterTime } from '../useWaterTime'
import { wallsByDay } from '../materials/glass'
import { buildHouse } from './build'
import { dayShare, setDay } from './daylight'
import { LampSpill } from './LampSpill'
import { Rooms } from './rooms/Rooms'
import { sunlit } from './sunlit'

/**
 * The main house: its building is made with the board, and everything in it and on its terraces comes just after. Its terrace edge runs along z = 0 with the building behind it, x from -6.6 to 6.6 and the water at y = 0;
 * the approved picture places it at (-0.6, 0, -6.75).
 */
export function House({ lamps }: { lamps: number }) {
  const { detail } = useQuality()
  const near = useBoard((s) => s.house)
  const geometry = useMemo(() => modelGeometry('house', detail, buildHouse), [detail])
  useWaterTime()
  useFrame(() => {
    const { t } = getEnvironment()
    setDay(t, look)
    wallsByDay.value = dayShare(t)
  })
  return (
    <group>
      <Sculpted geometry={geometry} detail={detail} lamps={lamps} grain={1} glass="walls" also={sunlit} />
      <Rooms house={geometry} near={near} />
      {detail === 'high' && <LampSpill lamps={lamps} />}
    </group>
  )
}
