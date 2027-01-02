import { type Ref, useEffect, useMemo } from 'react'
import type { Group, Mesh } from 'three'
import type { GlobePiece } from '../../world'
import type { BoardMaterials } from '../board/materials'
import { GLOBE } from '../layout'
import { buildPlinth } from './standGeometry'

/** The finer globe is slighter at the foot, so its steps of stone are too. */
const NARROWER: [number, number, number] = [0.9, 1, 0.9]

interface Props {
  piece: GlobePiece
  materials: BoardMaterials
  stand: Ref<Group>
  stone: Ref<Mesh>
}

/** The lit band with the name of the game, the fluted cup, the hoop and the foot, on two steps of stone. */
export function FineStand({ piece, materials, stand, stone }: Props) {
  const plinth = useMemo(buildPlinth, [])
  useEffect(() => () => plinth.dispose(), [plinth])
  return (
    <group ref={stand} position-y={GLOBE.centre / GLOBE.radius}>
      <primitive object={piece.band} />
      <primitive object={piece.metal} />
      <mesh ref={stone} geometry={plinth} material={materials.plinth} position-y={-GLOBE.centre / GLOBE.radius} scale={NARROWER} castShadow receiveShadow />
    </group>
  )
}
