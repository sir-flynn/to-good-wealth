import { useEffect, useMemo } from 'react'
import { BRONZE } from '../board/finishes'
import type { BoardMaterials } from '../board/materials'
import { buildPlinth, buildStand } from './standGeometry'

/** What the globe rests on: a turned bronze foot on two steps of stone. */
export function Stand({ materials }: { materials: BoardMaterials }) {
  const { stand, plinth } = useMemo(() => ({ stand: buildStand(), plinth: buildPlinth() }), [])
  useEffect(() => () => {
    stand.dispose()
    plinth.dispose()
  }, [stand, plinth])
  return (
    <>
      <mesh geometry={stand} castShadow receiveShadow><meshStandardMaterial {...BRONZE} /></mesh>
      <mesh geometry={plinth} material={materials.plinth} castShadow receiveShadow />
    </>
  )
}
