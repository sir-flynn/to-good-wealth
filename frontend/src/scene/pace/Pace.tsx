import { useStore, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { backlog } from './backlog'
import { cardTime } from './CardTime'
import { tellJudges } from './FrameTimes'
import { lateSize } from './lateSize'
import { isMoving, keepMoving } from './leases'
import { Pacer } from './Pacer'
import { thrift } from '../stage/thrift'
import { useCameraMoving } from './useCameraMoving'

const PASSIVE = { capture: true, passive: true }

/** Full speed from the moment a hand is on the picture, rather than from when the camera has been seen to move. */
function useHand() {
  const connected = useThree(s => s.events.connected) as HTMLElement | undefined
  const canvas = useThree(s => s.gl.domElement)
  const surface = connected ?? canvas
  useEffect(() => {
    let end = () => {}
    const press = () => {
      end()
      end = keepMoving('hand')
    }
    const release = () => end()
    const wheel = () => keepMoving('hand')()
    surface.addEventListener('pointerdown', press, PASSIVE)
    surface.addEventListener('wheel', wheel, PASSIVE)
    addEventListener('pointerup', release, PASSIVE)
    addEventListener('pointercancel', release, PASSIVE)
    return () => {
      end()
      surface.removeEventListener('pointerdown', press, PASSIVE)
      surface.removeEventListener('wheel', wheel, PASSIVE)
      removeEventListener('pointerup', release, PASSIVE)
      removeEventListener('pointercancel', release, PASSIVE)
    }
  }, [surface])
}

/**
 * Draws the picture: as often as the eye can use while something moves, and less often while only the water and sky do. The
 * canvas never draws by itself. While `held` is true the last picture stays.
 */
export function Pace({ held }: { held: RefObject<boolean> }) {
  const store = useStore()
  const gl = useThree(s => s.gl)
  const size = useRef<ReturnType<typeof lateSize>>(null)
  const pacer = useMemo(() => new Pacer(), [])
  useHand()
  useCameraMoving()

  useEffect(() => {
    const visibility = () => pacer.interrupted()
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [pacer])

  useEffect(() => store.subscribe((now, before) => {
    if (now.size !== before.size || now.viewport.dpr !== before.viewport.dpr) pacer.hurry()
  }), [store, pacer])

  useLayoutEffect(() => {
    const late = size.current = lateSize(gl)
    return () => late.end()
  }, [gl])

  useEffect(() => {
    let request = 0
    const refresh = (now: number) => {
      request = requestAnimationFrame(refresh)
      if (document.hidden) return
      if (held.current) return pacer.held()
      if (backlog.full(now) || (thrift.busy && !isMoving() && backlog.resting(now))) return
      const drawing = pacer.tick(now, isMoving(), thrift.busy)
      if (!drawing) return
      const { advance, clock } = store.getState()
      tellJudges(drawing.measured)
      size.current?.settle()
      cardTime.now?.begin()
      advance(clock.elapsedTime + drawing.step / 1000) // in seconds, as the canvas expects when it is driven from outside
      cardTime.now?.end()
      backlog.drew(now)
    }
    request = requestAnimationFrame(refresh)
    return () => cancelAnimationFrame(request)
  }, [store, pacer, held])

  return null
}
