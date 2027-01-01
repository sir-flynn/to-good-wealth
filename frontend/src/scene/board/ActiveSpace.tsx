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

/** The lamplight line round the space in play, and its lamp, which is there before any game: every shader depends on the number of lights, and the page would stand still while all of them were made again. */
export function ActiveSpace({ spot, materials }: Partial<Pick<Props, 'spot'>> & Pick<Props, 'materials'>) {
  const { shadows } = useQuality()
  const light = useRef<PointLight>(null)
  useFrame(({ clock }) => { if (light.current) light.current.intensity = spot ? LIGHT * breathAt(clock.elapsedTime) : 0 })
  const [x, y, z] = spot ? tileOf(spot.ring, spot.pos).position : [0, 0, 0]
  return (
    <>
      {spot && <Lit spot={spot} materials={materials} />}
      {/* fades slowly, or it would set fire to a tall piece standing right against it */}
      {shadows && <pointLight name="space in play" ref={light} color={LAMP} intensity={0} distance={2} decay={1} position={[x, y + 0.45, z + 0.2]} />}
    </>
  )
}

const breathAt = (seconds: number) => (useSettings.getState().reducedMotion ? 1 : 1 + Math.sin(seconds * 2.2) * 0.18)

function Lit({ spot, materials }: Props) {
  const { ring, pos } = spot
  const [x, y, z] = tileOf(ring, pos).position
  const outline = useMemo(() => buildOutline(RINGS[ring].pitch - JOINT), [ring])
  const icon = useMemo(() => buildLitIcon(ring, pos), [ring, pos])
  const glow = useMemo(() => new MeshStandardMaterial({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.6 }), [])
  useEffect(() => () => outline.dispose(), [outline])
  useEffect(() => () => icon.dispose(), [icon])
  useEffect(() => () => glow.dispose(), [glow])

  useFrame(({ clock }) => { glow.emissiveIntensity = 2.6 * breathAt(clock.elapsedTime) })

  return (
    <group>
      <mesh geometry={outline} material={glow} position={[x, y + 0.012, z]} />
      {/* lamplight would be lost on pale stone, where the dark icon already stands out */}
      {!hasDarkInlay(KINDS[ring][pos]) && <mesh geometry={icon} material={materials.litInlay} position={[0, 0.001, 0]} />}
    </group>
  )
}
