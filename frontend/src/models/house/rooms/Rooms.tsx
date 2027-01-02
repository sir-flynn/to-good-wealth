import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MathUtils, Matrix4, type Mesh, Vector3 } from 'three'
import { getEnvironment } from '../../../environment/useEnvironment'
import { useQuality } from '../../../settings/quality'
import { Flames } from '../../fire/Fire'
import type { FireLine } from '../../fire/fireLines'
import { glassFor } from '../../materials/glass'
import type { ModelGeometry } from '../../sculpt/model'
import type { RoomsGeometry } from './build'
import { HEARTH_FIRE, TABLE_FIRE } from './fires'
import { lampsOf } from './lampTimes'
import { ROOMS } from './names'
import { makingOf } from './roomsFor'
import { createRoomsMaterial, type RoomsMaterial } from './roomsMaterial'
import { useRooms } from './useRooms'

/** The fire indoors, and the one between the seats on the terrace. */
const FIRES: FireLine[] = [
  { at: [HEARTH_FIRE.x, 0.522, HEARTH_FIRE.z], length: 0.74, height: 0.2, depth: 0.09, shades: [] },
  { at: [TABLE_FIRE.x, 0.494, TABLE_FIRE.z], length: 0.52, height: 0.17, depth: 0.085, shades: [] },
]
/** Behind this, and between these sides, nobody sees more of the rooms than slits of light. */
const BACK = { z: -4.9, reach: 5 }

const eye = new Vector3()
const toHouse = new Matrix4()

/** Everything in the house and on its terraces, lit room by room. `near` is for whoever has come close, who sees what is small too. */
export function Rooms({ house, near }: { house: ModelGeometry; near: boolean }) {
  const quality = useQuality()
  const { detail, surface } = quality
  const making = makingOf(quality)
  const polished = making === 'fine'
  const always = useRooms(making, 'rooms', true)
  const close = useRooms(making, 'close', near && making !== 'plain') // the plainest has nothing more to show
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
      {/* keyed by what was made, so that the picture of the last level keeps its own when the next ones come */}
      {[always, close].map((rooms, i) => rooms && <Furnished key={`${i} ${(rooms.inside ?? rooms.outside)?.uuid}`} rooms={rooms} own={own} surface={surface} inside={(mesh) => { insides.current[i] = mesh }} small={i > 0} />)}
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
      {glass && <mesh geometry={glass} material={glassFor(surface, 'rooms')} />}
    </group>
  )
}
