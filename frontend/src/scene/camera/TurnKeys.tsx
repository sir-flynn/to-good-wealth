import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { type EventDispatcher, Spherical, Vector3 } from 'three'

/** Before the rig, which takes the camera from wherever it finds it. */
const BEFORE_RIG = -3
/** Radians a second round and up, and how fast it comes closer. */
const KEYS: Record<string, readonly [round: number, up: number, closer: number]> = {
  ArrowLeft: [-0.9, 0, 0], ArrowRight: [0.9, 0, 0], ArrowUp: [0, -0.6, 0], ArrowDown: [0, 0.6, 0],
  '+': [0, 0, -0.9], '=': [0, 0, -0.9], '-': [0, 0, 0.9], _: [0, 0, 0.9],
}

const offset = new Vector3()
const spherical = new Spherical()

/** Turns the picture by the keyboard as a hand does: the rig is told of a hand, and the controls keep it within the same limits. */
export function TurnKeys() {
  const controls = useThree(s => s.controls) as unknown as (EventDispatcher<{ start: object; end: object }> & { target: Vector3 }) | null
  const held = useRef(new Set<string>())

  useEffect(() => {
    if (!controls) return
    const keys = held.current
    const letGo = () => {
      if (!keys.size) return
      keys.clear()
      controls.dispatchEvent({ type: 'end' })
    }
    const down = (event: KeyboardEvent) => {
      const { key, ctrlKey, metaKey, altKey } = event
      if (!KEYS[key] || ctrlKey || metaKey || altKey || document.querySelector('dialog[open]')) return
      event.preventDefault()
      if (!keys.size) controls.dispatchEvent({ type: 'start' })
      keys.add(key)
    }
    const up = ({ key }: KeyboardEvent) => {
      if (key === 'Shift' || (keys.has(key) && keys.size === 1)) letGo() // a plus is never heard of again once its shift has gone
      else keys.delete(key)
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', letGo)
    return () => {
      letGo()
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', letGo)
    }
  }, [controls])

  useFrame(({ camera }, delta) => {
    if (!controls || !held.current.size) return
    spherical.setFromVector3(offset.subVectors(camera.position, controls.target))
    for (const key of held.current) {
      const [round, up, closer] = KEYS[key]
      spherical.theta += round * delta
      spherical.phi += up * delta
      spherical.radius *= Math.exp(closer * delta)
    }
    camera.position.copy(controls.target).add(offset.setFromSpherical(spherical.makeSafe()))
  }, BEFORE_RIG)

  return null
}
