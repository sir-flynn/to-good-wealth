import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { Sculpted } from '../Sculpture'
import { useWaterTime } from '../useWaterTime'
import { AqualotWater } from './AqualotWater'
import { HIGHLIGHT } from './DreamModel'
import { letFlareBe } from './flareLight'
import { HullRing } from './HighlightRing'
import { useDreamGeometry } from './load/useDreamGeometry'

interface MooredAqualotProps {
  /** Whether the camera has come over for a closer look. */
  near: boolean
  highlighted: boolean
  lamps: number
}

/** Aqualot at anchor on the open water, riding it very slightly. */
export function MooredAqualot({ near, highlighted, lamps }: MooredAqualotProps) {
  const quality = useQuality()
  const detail = near ? quality.detail : 'low'
  const { shown, model } = useDreamGeometry(near ? 'aqualot-at-sea' : 'aqualot-afar', detail, near)
  const hull = useRef<Group>(null)
  useWaterTime()
  useMemo(() => { if (model && shown) letFlareBe(model) }, [model, shown])
  useFrame(({ clock }) => {
    if (!hull.current || useSettings.getState().reducedMotion) return
    const t = clock.elapsedTime
    hull.current.rotation.x = Math.sin(t * 0.55) * 0.008
    hull.current.rotation.y = Math.sin(t * 0.13) * 0.03
    hull.current.position.y = Math.sin(t * 0.4) * 0.015
  })
  if (!model || !shown) return null // open water until she has been fetched, rather than a bare plinth
  return (
    <>
      <AqualotWater />
      <group ref={hull}>
        <Sculpted geometry={model} detail={detail} lamps={highlighted ? Math.max(lamps, HIGHLIGHT) : lamps} grain={1} beyond />
        {highlighted && <HullRing />}
      </group>
    </>
  )
}
