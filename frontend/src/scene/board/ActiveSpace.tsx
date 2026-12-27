import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MeshStandardMaterial, type PointLight } from 'three'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { JOINT, RINGS, tileOf } from '../layout'
import { KINDS, type Spot } from '../spaces'
import { hasDarkInlay, LAMP } from './finishes'
import { buildLitIcon, buildOutline } from './geometry'
import type { BoardMaterials } from './materials'

const LIGHT = 1.9

interface Props { spot: Spot; materials: BoardMaterials }

/** The lamplight line round the space in play. */
export function ActiveSpace({ spot, materials }: Props) {
  const { ring, pos } = spot
  const { shadows } = useQuality()
  const light = useRef<PointLight>(null)
  const [x, y, z] = tileOf(ring, pos).position
  const outline = useMemo(() => buildOutline(RINGS[ring].pitch - JOINT), [ring])
  const icon = useMemo(() => buildLitIcon(ring, pos), [ring, pos])
  const glow = useMemo(() => new MeshStandardMaterial({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.6 }), [])
  useEffect(() => () => outline.dispose(), [outline])
  useEffect(() => () => icon.dispose(), [icon])
  useEffect(() => () => glow.dispose(), [glow])

  useFrame(({ clock }) => {
    const breath = useSettings.getState().reducedMotion ? 1 : 1 + Math.sin(clock.elapsedTime * 2.2) * 0.18
    glow.emissiveIntensity = 2.6 * breath
    if (light.current) light.current.intensity = LIGHT * breath
  })

  return (
    <group>
      <mesh geometry={outline} material={glow} position={[x, y + 0.012, z]} />
      {/* lamplight would be lost on pale stone, where the dark icon already stands out */}
      {!hasDarkInlay(KINDS[ring][pos]) && <mesh geometry={icon} material={materials.litInlay} position={[0, 0.001, 0]} />}
      {/* fades slowly, or it would set fire to a tall piece standing right against it; kept mounted between spaces so the number of lights, and so the shaders, never change */}
      {shadows && <pointLight ref={light} color={LAMP} distance={2} decay={1} position={[x, y + 0.45, z + 0.2]} />}
    </group>
  )
}
