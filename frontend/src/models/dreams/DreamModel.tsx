import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { type Group, MathUtils } from 'three'
import { useQuality } from '../../settings/quality'
import { PLOT_SCALE } from '../../scene/layout'
import { useMoving } from '../../scene/pace/useMoving'
import { useSettings } from '../../settings/store'
import { Fire } from '../fire/Fire'
import { Sculpted } from '../Sculpture'
import { useWaterTime } from '../useWaterTime'
import { HighlightRing } from './HighlightRing'
import type { SculptureId } from './load/loadDream'
import { useDreamGeometry } from './load/useDreamGeometry'

const GRAIN = 3
/** Deep enough that the tallest dream starts out of sight. */
const DEPTH = 2.6
const SETTLED = 0.005

/** How brightly a highlighted dream is lit by day. */
export const HIGHLIGHT = 0.75

interface DreamModelProps {
  sculpture: SculptureId | null
  /** Where each sculpture stands, as one is entered here and another there. */
  standing: (sculpture: SculptureId | null) => { position: [number, number, number]; rotation: number }
  /** Whether the camera has come over for a closer look. */
  near: boolean
  highlighted: boolean
  lamps: number
}

/**
 * A dream on an island of its own, round a 3 x 3 plinth: origin at the centre of the base, facing +z. A new one rises out of the water in place
 * of the last. A highlighted dream keeps its lights on by day.
 */
export function DreamModel({ sculpture, standing, near, highlighted, lamps }: DreamModelProps) {
  const quality = useQuality()
  const detail = near ? quality.detail : quality.distant
  const { shown, model } = useDreamGeometry(sculpture, detail, near)
  const stand = useRef<Group>(null)
  const tell = useMoving('dream')
  useWaterTime()
  useLayoutEffect(() => {
    if (stand.current && !useSettings.getState().reducedMotion) stand.current.position.y = -DEPTH
  }, [shown])
  useFrame((_, delta) => {
    if (!stand.current) return
    stand.current.position.y = MathUtils.damp(stand.current.position.y, 0, 6, delta)
    tell(stand.current.position.y < -SETTLED)
  })
  if (!model) return null
  const lit = highlighted ? Math.max(lamps, HIGHLIGHT) : lamps
  const { position, rotation } = standing(shown ?? null) // the last one stays where it was until the next is ready
  return (
    <group position={position} rotation-y={rotation} scale={PLOT_SCALE}><group ref={stand}>
      <Sculpted geometry={model} detail={detail} lamps={lit} grain={GRAIN} beyond />
      <Fire sculpture={shown} geometry={model} lamps={lit} />
      {highlighted && shown && <HighlightRing sculpture={shown} />}
    </group></group>
  )
}
