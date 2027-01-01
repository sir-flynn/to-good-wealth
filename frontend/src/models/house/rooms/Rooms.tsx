import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MathUtils, Matrix4, type Mesh, Vector3 } from 'three'
import { getEnvironment } from '../../../environment/useEnvironment'
import { useQuality } from '../../../settings/quality'
import { persist } from '../../dreams/load/persist'
import { Flames } from '../../fire/Fire'
import type { FireLine } from '../../fire/fireLines'
import { glassFor } from '../../materials/glass'
import type { ModelGeometry } from '../../sculpt/model'
import type { RoomsGeometry } from './build'
import { lampsOf } from './lampTimes'
import { ROOMS } from './names'
import { makingOf, roomsFor } from './roomsFor'
import { createRoomsMaterial, type RoomsMaterial } from './roomsMaterial'
import type { Part } from './setting'

/** The fire indoors, and the one between the seats on the terrace. */
const FIRES: FireLine[] = [
  { at: [-1.46, 0.522, -4.33], length: 0.74, height: 0.2, depth: 0.09, shades: [] },
  { at: [4.7, 0.494, -0.83], length: 0.52, height: 0.17, depth: 0.085, shades: [] },
]
/** Behind this, and between these sides, nobody sees more of the rooms than slits of light. */
const BACK = { z: -4.9, reach: 5 }

const eye = new Vector3()
const toHouse = new Matrix4()

/** What is asked for once it is there, and before that whatever was there last. */
function useRooms(part: Part, wanted: boolean): RoomsGeometry | null {
  const making = makingOf(useQuality())
  const [rooms, setRooms] = useState<RoomsGeometry | null>(null)
  useEffect(() => {
    if (!wanted) return
    let current = true
    const stop = persist(() => roomsFor(making, part).then((made) => { if (current) setRooms(made) }), () => {})
    return () => {
      current = false
      stop()
    }
  }, [making, part, wanted])
  // the graphics card has its room back; what is kept can be drawn again
  useEffect(() => () => { for (const geometry of Object.values(rooms ?? {})) geometry?.dispose() }, [rooms])
  return rooms
}

/** Everything in the house and on its terraces, lit room by room. `near` is for whoever has come close, who sees what is small too. */
export function Rooms({ house, near }: { house: ModelGeometry; near: boolean }) {
  const quality = useQuality()
  const { detail, surface } = quality
  const polished = makingOf(quality) === 'fine'
  const always = useRooms('rooms', true)
  const close = useRooms('close', near && makingOf(quality) !== 'plain') // the plainest has nothing more to show
  const own = useMemo(() => createRoomsMaterial({ detail, surface }, polished), [detail, surface, polished])
  useEffect(() => () => own.material.dispose(), [own])
  useLayoutEffect(() => own.shelter(house.solid), [own, house])
  const insides = useRef<(Mesh | null)[]>([])
  const [evening, setEvening] = useState(0)

  useFrame(({ camera }, delta) => {
    const { t, lamps } = getEnvironment()
    ROOMS.forEach((room, i) => { own.rooms.value[i] = MathUtils.damp(own.rooms.value[i], always ? lampsOf(room, t, lamps) : 0, 4, delta) })
    own.fire.value = MathUtils.damp(own.fire.value, always ? lamps : 0, 3, delta)
    const burns = Math.round(lamps * 10) / 10
    if (burns !== evening) setEvening(burns)
    const [mesh] = insides.current
    if (!mesh) return
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(toHouse.copy(mesh.matrixWorld).invert())
    const seen = !(eye.z < BACK.z && Math.abs(eye.x) < BACK.reach)
    for (const each of insides.current) if (each) each.visible = seen
  })

  return (
    <>
      {/* stands in for the rooms while shaders are prepared, as they come later */}
      <mesh geometry={house.solid} material={own.material} visible={false} dispose={null} />
      {[always, near ? close : null].map((rooms, i) => rooms && <Furnished key={i} rooms={rooms} own={own} surface={surface} inside={(mesh) => { insides.current[i] = mesh }} small={i > 0} />)}
      {always && FIRES.map((line) => <Flames key={line.at[0]} line={line} lamps={evening} />)}
    </>
  )
}

function Furnished({ rooms: { inside, outside, glass }, own: { material }, surface, inside: hold, small }: {
  rooms: RoomsGeometry; own: RoomsMaterial; surface: Parameters<typeof glassFor>[0]; inside: (mesh: Mesh | null) => void; small: boolean
}) {
  return (
    <group dispose={null}>
      {inside && <mesh ref={hold} geometry={inside} material={material} receiveShadow />}
      {outside && <mesh geometry={outside} material={material} castShadow={!small} receiveShadow />}
      {glass && <mesh geometry={glass} material={glassFor(surface)} />}
    </group>
  )
}
