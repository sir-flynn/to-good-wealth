import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { leaveTopLevel } from './store'

/** Mounted inside the Canvas. A graphics card that gives up on the top level comes back to the one below it. */
export function LostContext() {
  const canvas = useThree(state => state.gl.domElement)
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', leaveTopLevel)
    return () => canvas.removeEventListener('webglcontextlost', leaveTopLevel)
  }, [canvas])
  return null
}
