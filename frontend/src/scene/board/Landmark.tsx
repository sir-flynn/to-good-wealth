import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { PillarBox } from '../../models'
import { money } from '../../net/money'
import type { Legacy } from '../../net/protocol'
import { Label } from '../labels/Label'
import { LANDMARK, type Vec3 } from '../layout'
import { useLamps } from '../useLamps'

const TAP_MS = 5000
const DRAG_PX = 8
const HEIGHT = 1.14
const LABEL_AT: Vec3 = [LANDMARK.x, HEIGHT * LANDMARK.scale + 0.12, LANDMARK.z]

export const legacyLine = ({ by, saved }: Pick<Legacy, 'by' | 'saved'>) =>
  `Started by ${by}. ${saved > 0 ? `It has saved this table ${money(saved)}.` : 'It has not saved anybody anything yet.'}`

/** What somebody gave to the whole table, standing in the court. Pointing at it or tapping it says who, and what it has saved. */
export function Landmark({ legacy }: { legacy: Legacy }) {
  const lamps = useLamps()
  const [hovered, setHovered] = useState(false)
  const [tapped, setTapped] = useState(false)

  useEffect(() => {
    if (!tapped) return
    const timer = setTimeout(() => setTapped(false), TAP_MS)
    return () => clearTimeout(timer)
  }, [tapped])

  const point = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (event.pointerType === 'mouse') setHovered(true)
  }
  const press = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (event.delta < DRAG_PX) setTapped(open => !open)
  }

  return (
    <>
      <group position={[LANDMARK.x, 0, LANDMARK.z]} rotation-y={LANDMARK.turn} scale={LANDMARK.scale}>
        <PillarBox lamps={lamps} />
        {/* a little larger than the box, for a fingertip */}
        <mesh visible={false} position-y={HEIGHT / 2} onPointerMove={point} onPointerOut={() => setHovered(false)} onClick={press}>
          <cylinderGeometry args={[0.36, 0.46, HEIGHT, 8]} />
        </mesh>
      </group>
      {(hovered || tapped) && <Label at={LABEL_AT} title={legacy.name} more={legacyLine(legacy)} />}
    </>
  )
}
