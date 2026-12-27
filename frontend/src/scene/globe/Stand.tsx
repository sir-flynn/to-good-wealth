import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { wetGlobe } from '../../environment/rainwater/wetProp'
import { wetten } from '../../environment/rainwater/wetten'
import { BRONZE } from '../board/finishes'
import type { BoardMaterials } from '../board/materials'
import { buildPlinth, buildStand } from './standGeometry'

/** What the globe rests on: a turned bronze foot on two steps of stone. */
export function Stand({ materials }: { materials: BoardMaterials }) {
  const { stand, plinth } = useMemo(() => ({ stand: buildStand(), plinth: buildPlinth() }), [])
  const bronze = useMemo(() => wetten(new MeshStandardMaterial(BRONZE), wetGlobe), [])
  useEffect(() => () => bronze.dispose(), [bronze])
  useEffect(() => () => {
    stand.dispose()
    plinth.dispose()
  }, [stand, plinth])
  return (
    <>
      <mesh geometry={stand} material={bronze} castShadow receiveShadow />
      <mesh geometry={plinth} material={materials.plinth} castShadow receiveShadow />
    </>
  )
}
