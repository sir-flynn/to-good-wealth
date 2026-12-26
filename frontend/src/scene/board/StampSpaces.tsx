import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { useGame, useMe } from '../../net/store'
import { JOINT, RINGS, tileOf } from '../layout'
import { LAMP } from './finishes'
import { buildLitIcon, buildOutline } from './geometry'
import type { BoardMaterials } from './materials'
import { stampSpaces } from './openStamps'

const RAISED = 0.011

/** Shows where a player short of stamps could earn one, a little dimmer than the space in play. */
export function StampSpaces({ materials }: { materials: BoardMaterials }) {
  const state = useGame(s => s.state)
  const me = useMe()
  const spaces = state && me ? stampSpaces(state, me) : []
  return spaces.length > 0 && <Lit spaces={spaces} materials={materials} />
}

function Lit({ spaces, materials }: { spaces: number[]; materials: BoardMaterials }) {
  const outline = useMemo(() => buildOutline(RINGS.outer.pitch - JOINT), [])
  const glow = useMemo(() => new MeshStandardMaterial({ color: LAMP, emissive: LAMP, emissiveIntensity: 0.9 }), [])
  useEffect(() => () => { outline.dispose(); glow.dispose() }, [outline, glow])
  return spaces.map(pos => <LitSpace key={pos} pos={pos} outline={outline} glow={glow} materials={materials} />)
}

interface LitSpaceProps {
  pos: number
  outline: ReturnType<typeof buildOutline>
  glow: MeshStandardMaterial
  materials: BoardMaterials
}

function LitSpace({ pos, outline, glow, materials }: LitSpaceProps) {
  const icon = useMemo(() => buildLitIcon('outer', pos), [pos])
  useEffect(() => () => icon.dispose(), [icon])
  const [x, y, z] = tileOf('outer', pos).position
  return (
    <>
      <mesh geometry={outline} material={glow} position={[x, y + RAISED, z]} />
      <mesh geometry={icon} material={materials.litInlay} position={[0, 0.001, 0]} />
    </>
  )
}
