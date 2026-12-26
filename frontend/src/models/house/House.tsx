import { useQuality } from '../../settings/quality'
import { Sculpture } from '../Sculpture'
import { useWaterTime } from '../useWaterTime'
import { buildHouse } from './build'
import { LampSpill } from './LampSpill'

/**
 * The main house. Its terrace edge runs along z = 0 with the building behind it, x from -6.6 to 6.6 and the water at y = 0;
 * the approved picture places it at (-0.6, 0, -6.75).
 */
export function House({ lamps }: { lamps: number }) {
  const { detail } = useQuality()
  useWaterTime()
  return (
    <group>
      <Sculpture name="house" builder={buildHouse} detail={detail} lamps={lamps} grain={1} />
      {detail === 'high' && <LampSpill lamps={lamps} />}
    </group>
  )
}
