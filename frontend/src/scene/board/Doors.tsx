import type { ThreeEvent } from '@react-three/fiber'
import { type ReactNode, useEffect, useState } from 'react'
import { useShallow } from 'zustand/shallow'
import { audio } from '../../audio'
import { useGame } from '../../net/store'
import { Label } from '../labels/Label'
import { AQUALOT, DREAM_PLOTS, HOUSE_POSITION, HOUSE_SCALE, PLOT_SCALE, standingOn, type Vec3 } from '../layout'
import { AT_SEA, seatsIn } from '../seats'
import { lookAt, useBoard } from '../store'
import { useGuide } from '../town/guide'
import { useAway } from '../world/away'
import { GlobeDoor } from '../world/GlobeDoor'

const DRAG_PX = 8
/** Round a plinth and as high as most dreams, in the board's units. */
const [ROUND, HIGH] = [1.6 * PLOT_SCALE, 1.7 * PLOT_SCALE]
/** The house without its water garden, and Aqualot, each in units of its own. */
const HOUSE: { middle: Vec3; size: Vec3 } = { middle: [0, 1.2, -2.6], size: [13, 2.4, 5.2] }
const YACHT: { middle: Vec3; size: Vec3 } = { middle: [0, 0.9, 0], size: [12.3, 1.8, 2.6] }

/** Whatever can be looked at closely may be pressed on the board, and says so when it is pointed at. */
export function Doors() {
  const open = useBoard(s => s.shot === null)
  const elsewhere = useGuide(s => s.at !== null || s.out)
  const away = useAway(s => s.place !== null || s.folded)
  return (
    <>
      <GlobeDoor />
      {open && !elsewhere && !away && <><HouseDoor /><DreamDoors /></>}
    </>
  )
}

function HouseDoor() {
  const looking = useBoard(s => s.house)
  const [x, y, z] = HOUSE_POSITION // its name goes to the right, clear of the corner of the page
  return (
    <Door at={HOUSE_POSITION} scale={HOUSE_SCALE} title="The house" labelAt={[x + 3.6, y + 2.3, z - 2]} looking={looking} onPress={() => lookAt('house')}>
      <Box {...HOUSE} />
    </Door>
  )
}

function DreamDoors() {
  const seats = useGame(useShallow(s => seatsIn(s.state)))
  const dreams = useGame(s => s.state?.dreams)
  const viewed = useBoard(s => s.viewing?.dreamId)
  const coming = useBoard(s => s.coming)
  return seats.map((id, plot) => {
    const dream = dreams?.find(each => each.id === id)
    if (!id || !dream) return null
    const { position: [x, y, z] } = standingOn(DREAM_PLOTS[plot], id)
    const door = { title: dream.name, looking: viewed === id, coming: coming === id, onPress: () => lookAt(id) }
    if (id === AT_SEA) {
      const [seaX, seaY, seaZ] = AQUALOT.position
      return (
        <Door key={plot} {...door} at={AQUALOT.position} turn={AQUALOT.rotation} scale={AQUALOT.scale} labelAt={[seaX, seaY + 2.6 * AQUALOT.scale, seaZ]}>
          <Box {...YACHT} />
        </Door>
      )
    }
    return (
      <Door key={plot} {...door} at={[x, y, z]} labelAt={[x, y + HIGH + 0.7, z]}>
        <mesh visible={false} position-y={HIGH / 2}><cylinderGeometry args={[ROUND, ROUND, HIGH, 16]} /></mesh>
      </Door>
    )
  })
}

const Box = ({ middle, size }: { middle: Vec3; size: Vec3 }) => <mesh visible={false} position={middle}><boxGeometry args={size} /></mesh>

interface DoorProps {
  at: Vec3
  turn?: number
  scale?: number
  labelAt: Vec3
  title: string
  /** The camera is there already, so a press brings it back. */
  looking: boolean
  /** It has been pressed, and is gone to once its model is there. */
  coming?: boolean
  onPress(): void
  children: ReactNode
}

function Door({ at, turn = 0, scale = 1, labelAt, title, looking, coming, onPress, children }: DoorProps) {
  const [hovered, setHovered] = useState(false)
  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => { document.body.style.cursor = '' }
  }, [hovered])

  const point = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (event.pointerType === 'mouse') setHovered(true)
  }
  const press = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (event.delta >= DRAG_PX) return
    audio.play('ui-click')
    setHovered(false)
    onPress()
  }
  return (
    <>
      <group position={at} rotation-y={turn} scale={scale} onPointerMove={point} onPointerOut={() => setHovered(false)} onClick={press}>{children}</group>
      {(hovered || coming) && !looking && <Label at={labelAt} title={title} more={coming ? 'The model is coming.' : 'Press to look closely.'} />}
    </>
  )
}
