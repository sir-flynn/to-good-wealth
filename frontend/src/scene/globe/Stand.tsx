import { useEffect, useMemo } from 'react'
import type { Material } from 'three'
import type { BoardMaterials } from '../board/materials'
import { buildPlinth, buildStand } from './standGeometry'

/** What the globe rests on: a turned bronze foot on two steps of stone. */
export function Stand({ materials, metal }: { materials: BoardMaterials; metal: Material }) {
  const { stand, plinth } = useMemo(() => ({ stand: buildStand(), plinth: buildPlinth() }), [])
  useEffect(() => () => {
    stand.dispose()
    plinth.dispose()
  }, [stand, plinth])
  return (
    <>
      <mesh geometry={stand} material={metal} castShadow receiveShadow />
      <mesh geometry={plinth} material={materials.plinth} castShadow receiveShadow />
    </>
  )
}
