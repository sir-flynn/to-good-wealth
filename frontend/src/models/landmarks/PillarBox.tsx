import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { type Group, MathUtils } from 'three'
import { useQuality } from '../../settings/quality'
import { useMoving } from '../../scene/pace/useMoving'
import { useSettings } from '../../settings/store'
import { Sculpture } from '../Sculpture'
import { buildPlainBill } from './plainBill'

const GRAIN = 5
/** Deep enough that it starts out of sight. */
const DEPTH = 1.3
const SETTLED = 0.005
/** Its mouth is lit by day as well, though never as brightly as after dark. */
const BY_DAY = 0.6

/** The pillar box that rises from the water when the Plain Bill is given away. Origin at the water's surface, facing +z. */
export function PillarBox({ lamps }: { lamps: number }) {
  const { detail } = useQuality()
  const stand = useRef<Group>(null)
  const tell = useMoving('landmark')
  useLayoutEffect(() => {
    if (stand.current && !useSettings.getState().reducedMotion) stand.current.position.y = -DEPTH
  }, [])
  useFrame((_, delta) => {
    if (!stand.current) return
    stand.current.position.y = MathUtils.damp(stand.current.position.y, 0, 3, delta)
    tell(stand.current.position.y < -SETTLED)
  })
  return (
    <group ref={stand}>
      <Sculpture name="plain-bill" builder={buildPlainBill} detail={detail} lamps={Math.max(lamps, BY_DAY)} grain={GRAIN} />
    </group>
  )
}
