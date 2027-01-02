import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { Sculpted } from '../Sculpture'
import { useWaterTime } from '../useWaterTime'
import { AqualotWater } from './AqualotWater'
import { HIGHLIGHT } from './DreamModel'
import { HullRing } from './HighlightRing'
import { useDreamGeometry } from './load/useDreamGeometry'
import { sideInTheLight } from './sideInTheLight'

interface MooredAqualotProps {
  /** Whether the camera has come over for a closer look. */
  near: boolean
  highlighted: boolean
  lamps: number
}

/** Aqualot at anchor on the open water, riding it very slightly. */
export function MooredAqualot({ near, highlighted, lamps }: MooredAqualotProps) {
  const quality = useQuality()
  // she is always there as she is seen from afar, and so for as long as the closer one is on its way, or if it never comes
  const afar = useDreamGeometry('aqualot-afar', 'low', true)
  const close = useDreamGeometry(near ? 'aqualot-at-sea' : null, quality.detail, true)
  const closer = near && close.shown === 'aqualot-at-sea'
  const model = closer ? close.model : afar.shown ? afar.model : null
  const anchored = useRef<Group>(null)
  const hull = useRef<Group>(null)
  useWaterTime()
  useFrame(({ clock }) => {
    if (!anchored.current || !hull.current || useSettings.getState().reducedMotion) return
    const t = clock.elapsedTime
    anchored.current.rotation.y = Math.sin(t * 0.13) * 0.03 // the water about her goes round with her, and stays level
    hull.current.rotation.x = Math.sin(t * 0.55) * 0.008
    hull.current.position.y = Math.sin(t * 0.4) * 0.015
  })
  if (!model) return null // open water until she has been fetched, rather than a bare plinth
  const detail = closer ? quality.detail : quality.distant // of her surface, for which the shaders of this level are ready
  return (
    <group ref={anchored}>
      <AqualotWater />
      <group ref={hull}>
        <Sculpted geometry={model} detail={detail} lamps={highlighted ? Math.max(lamps, HIGHLIGHT) : lamps} grain={1} beyond also={sideInTheLight} />
        {highlighted && <HullRing />}
      </group>
    </group>
  )
}
