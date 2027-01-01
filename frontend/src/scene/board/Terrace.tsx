import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { getEnvironment } from '../../environment/useEnvironment'
import type { Preset } from '../../settings/quality'
import { buildInlays } from './geometry'
import type { BoardMaterials } from './materials'
import { terraceFor } from './terraceFor'

interface Props { materials: BoardMaterials; detail: Preset['detail']; surface: Preset['surface'] }

/** The paving, kerbs, steps and inlays of both rings, one mesh for each finish. */
export function Terrace({ materials, detail, surface }: Props) {
  const blocks = terraceFor({ detail, surface })
  const inlays = useMemo(() => ({ pale: buildInlays(false), dark: buildInlays(true) }), [])
  // the graphics card has its room back; what is kept can be drawn again
  useEffect(() => () => blocks.forEach(([, geometry]) => geometry.dispose()), [blocks])
  useEffect(() => () => Object.values(inlays).forEach(geometry => geometry.dispose()), [inlays])

  useFrame(() => materials.light(getEnvironment().lamps))

  return (
    <group>
      {blocks.map(([finish, geometry]) => (
        <mesh key={finish} geometry={geometry} material={materials.paving[finish]} castShadow receiveShadow />
      ))}
      <mesh geometry={inlays.pale} material={materials.paleInlay} receiveShadow />
      <mesh geometry={inlays.dark} material={materials.darkInlay} receiveShadow />
    </group>
  )
}
