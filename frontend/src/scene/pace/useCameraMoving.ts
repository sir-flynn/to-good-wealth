import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { type PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { useMoving } from './useMoving'

const AFTER_CONTROLS = -0.9
/** Radians a second. Slower than this, as the drift in the lobby is, a picture at rest moves by less than a pixel each time. */
const NOTICEABLE = 0.02

/** Keeps the picture at full speed while the camera moves, whoever is moving it. */
export function useCameraMoving() {
  const tell = useMoving('camera')
  const controls = useThree(s => s.controls) as { target: Vector3 } | null
  const last = useRef({ position: new Vector3(), turn: new Quaternion(), lens: new Vector3() })
  const lens = useRef(new Vector3())

  useFrame(({ camera }, delta) => {
    const { position, quaternion, view } = camera as PerspectiveCamera
    if (view) lens.current.set(view.offsetX / view.fullHeight, view.offsetY / view.fullHeight, 0)
    const before = last.current
    const away = controls ? position.distanceTo(controls.target) : position.length()
    const moved = Math.max(
      position.distanceTo(before.position) / Math.max(away, 1),
      quaternion.angleTo(before.turn),
      lens.current.distanceTo(before.lens),
    )
    tell(moved > NOTICEABLE * delta)
    before.position.copy(position)
    before.turn.copy(quaternion)
    before.lens.copy(lens.current)
  }, AFTER_CONTROLS)
}
