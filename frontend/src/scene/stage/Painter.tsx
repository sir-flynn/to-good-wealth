import { useFrame } from '@react-three/fiber'
import type { Scene } from 'three'
import { gate } from '../change/newcomers'
import { understudy } from '../change/understudy'
import { useFinish } from '../effects/useFinish'
import { stage } from './stage'

/** The canvas leaves drawing to whoever asks for a place above 0. Nothing else may, or there would be two pictures. */
const DRAWS = 1

/** Draws every picture, at every level. The lowest has no finishing passes and draws the board straight to the screen. */
export function Painter() {
  const finish = useFinish()
  useFrame(({ gl, scene, camera }, delta) => {
    const board = (seconds: number) => {
      const draw = (what: Scene) => (finish ? finish.draw(what, seconds) : gl.render(what, camera))
      if (understudy.now) return understudy.now.paint(draw)
      gate.now?.look()
      draw(scene)
    }
    stage.paint(gl, delta, board)
  }, DRAWS)
  return null
}
