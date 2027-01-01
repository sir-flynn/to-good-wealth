import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { judging, measured, whenJudgedAgain } from '../scene/pace/FrameTimes'
import { Load } from '../scene/pace/Load'
import { useDots } from '../scene/stage/thrift'
import { dotsOf, sidesFor, whenForgotten } from './fewerDots'
import type { Level } from './levels'
import { qualityOf } from './quality'
import { RenderScale } from './renderScale'
import { useSettings } from './store'
import { useCanvasRatio } from './useRatio'

/** If nothing is heard of the card for so many pictures, Auto no longer waits for it. */
const HEARD_WITHIN = 600

// Outlives any one stay on Low, so coming back to it resumes at the scale that worked.
const scale = new RenderScale()
whenForgotten(() => scale.forget()) // also while another level is shown

/**
 * Mounted inside the Canvas: lowers the resolution while pictures come too slowly, whether the level was chosen or is automatic. Low may go below one dot
 * for each point of the page. Every other level stops there, and keeps the canvas as it is: only what is drawn for it gets smaller.
 */
export function LowResolution() {
  const level = useSettings((s) => s.shownQuality)
  const auto = useSettings((s) => s.quality === 'auto')
  if (level === 'low') return <Watch />
  return auto && level === 'ultra' ? null : <WatchBoard key={level} level={level} /> // where that is too much, Auto goes back to the level below
}

function WatchBoard({ level }: { level: Level }) {
  const gl = useThree((s) => s.gl)
  const ratio = useCanvasRatio(qualityOf(level))
  const load = useMemo(() => new Load(gl.getContext() as WebGL2RenderingContext), [gl])
  const dots = useMemo(() => dotsOf(`board ${level}`, sidesFor(ratio)), [level, ratio])
  const slow = useRef<boolean | null>(null)
  const silent = useRef(0)

  useEffect(() => {
    const tell = () => useDots.setState({ kept: dots.side, settling: dots.room && slow.current !== false })
    tell()
    const stops = [whenJudgedAgain(() => load.stop()), whenForgotten(() => {
      load.forget()
      slow.current = null
      silent.current = 0
      tell()
    })]
    return () => {
      for (const stop of stops) stop()
      load.stop()
      useDots.setState({ kept: 1, settling: false })
    }
  }, [dots, load])

  useFrame(() => {
    if (!judging()) return load.stop()
    const now = performance.now()
    if (!dots.room) return load.stop() // nothing would come of it, and looking twice costs work
    const found = load.look(now, measured.ms)
    if (found === null && ++silent.current !== HEARD_WITHIN) return
    silent.current = 0
    slow.current = found ?? false
    if (found !== null) dots.hear(found, now)
    const [kept, settling] = [dots.side, dots.room && slow.current]
    const before = useDots.getState()
    if (before.kept !== kept || before.settling !== settling) useDots.setState({ kept, settling })
  })

  return null
}

function Watch() {
  useEffect(() => {
    const tell = () => useSettings.setState({ renderScale: scale.value })
    tell()
    const stops = [whenJudgedAgain(() => scale.pause()), whenForgotten(tell)]
    return () => {
      for (const stop of stops) stop()
      useSettings.setState({ renderScale: 1 })
    }
  }, [])

  useFrame(() => {
    if (measured.ms && scale.frame(measured.ms)) useSettings.setState({ renderScale: scale.value })
  })

  return null
}
