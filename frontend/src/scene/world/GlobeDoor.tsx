import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { audio } from '../../audio'
import { Label } from '../labels/Label'
import { GLOBE, type Vec3 } from '../layout'
import { useBoard } from '../store'
import { choose, useAway } from './away'

const DRAG_PX = 8
/** A little larger than the ball, for a fingertip. */
const REACH = GLOBE.radius * 1.08
const CENTRE: Vec3 = [GLOBE.position[0], GLOBE.centre, GLOBE.position[2]]
const LABEL_AT: Vec3 = [CENTRE[0], CENTRE[1] + GLOBE.radius + 0.42, CENTRE[2]]

/** The globe can be pressed whenever there is somewhere to go, and says so when it is pointed at. */
export function GlobeDoor() {
  const open = useAway(s => s.destinations.length > 0 && !s.place)
  const looking = useBoard(s => s.viewing !== null)
  const [hovered, setHovered] = useState(false)
  const ready = open && !looking

  useEffect(() => {
    if (!ready || !hovered) return
    document.body.style.cursor = 'pointer'
    return () => { document.body.style.cursor = '' }
  }, [ready, hovered])

  if (!ready) return null
  const point = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (event.pointerType === 'mouse') setHovered(true)
  }
  const press = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (event.delta >= DRAG_PX) return
    audio.play('ui-click')
    setHovered(false)
    choose(true)
  }
  return (
    <>
      <mesh visible={false} position={CENTRE} onPointerMove={point} onPointerOut={() => setHovered(false)} onClick={press}>
        <sphereGeometry args={[REACH, 16, 12]} />
      </mesh>
      {hovered && <Label at={LABEL_AT} title="Look round the world" more="Press the globe to choose a place." />}
    </>
  )
}
