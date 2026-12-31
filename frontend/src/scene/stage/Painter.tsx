import { useFrame } from '@react-three/fiber'
import { useFinish } from '../effects/useFinish'
import { stage } from './stage'

/** The canvas leaves drawing to whoever asks for a place above 0. Nothing else may, or there would be two pictures. */
const DRAWS = 1

/** Draws every picture, at every level. The lowest has no finishing passes and draws the board straight to the screen. */
export function Painter() {
  const finish = useFinish()
  useFrame(({ gl, scene, camera }, delta) => {
    stage.paint(gl, delta, finish ? seconds => finish.composer.render(seconds) : () => gl.render(scene, camera))
  }, DRAWS)
  return null
}
