import { useThree } from '@react-three/fiber'
import { type RefObject, useEffect } from 'react'
import { useBoard } from '../scene/store'
import { leaveTopLevel } from './store'

const PATIENCE_MS = 2000 // most come back at once

/**
 * Mounted inside the Canvas. A graphics card that gives up on the top level comes back to the one below it. Until it does, or if it never does, the
 * board in lines stands in for its picture, and the game goes on. While the picture is `held` there is none yet, whoever is back.
 */
export function LostContext({ held }: { held: RefObject<boolean> }) {
  const canvas = useThree(state => state.gl.domElement)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const lost = () => {
      leaveTopLevel()
      clearTimeout(timer)
      timer = setTimeout(() => useBoard.setState({ picture: 'failed' }), PATIENCE_MS)
    }
    const back = () => {
      clearTimeout(timer)
      if (!held.current) useBoard.setState({ picture: 'drawn' })
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', back)
    return () => {
      clearTimeout(timer)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', back)
    }
  }, [canvas, held])
  return null
}
