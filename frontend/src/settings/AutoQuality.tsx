import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { CardTime, cardTime } from '../scene/pace/CardTime'
import { measured, whenJudgedAgain } from '../scene/pace/FrameTimes'
import { keepMoving } from '../scene/pace/leases'
import { Governor } from './governor'
import type { Level } from './levels'
import { autoGuess, autoHighest, learn, setAutoLevel, timesAutoFailed, useSettings } from './store'

/** Mounted inside the Canvas: while quality is Auto, steps it on measured frame time. */
export function AutoQuality() {
  const auto = useSettings((s) => s.quality === 'auto')
  return auto ? <Measure /> : null
}

function Measure() {
  const gl = useThree((s) => s.gl)
  const governor = useRef<Governor>(null)
  const atFullPace = useRef(() => {})

  useEffect(() => {
    governor.current = new Governor(useSettings.getState().activeQuality, autoHighest, autoGuess, timesAutoFailed)
    governor.current.onLearn = learn
    const pause = () => governor.current?.pause()
    let tried: Level | null = null
    const stopTrial = () => {
      atFullPace.current()
      cardTime.now?.stop()
      cardTime.now = null
    }
    // Each level is tried out as soon as it is on the canvas, which is behind the first page for the first one. At full pace, since a card
    // that has little to do also takes its time.
    const tryOut = () => {
      const { shownQuality } = useSettings.getState()
      pause()
      if (shownQuality === tried) return
      stopTrial()
      tried = shownQuality
      cardTime.now = new CardTime(gl.getContext() as WebGL2RenderingContext)
      if (!cardTime.now.over) atFullPace.current = keepMoving('trial of a level')
    }
    const stop = whenJudgedAgain(tryOut)
    document.addEventListener('visibilitychange', pause)
    return () => {
      stop()
      stopTrial()
      document.removeEventListener('visibilitychange', pause)
    }
  }, [gl])

  useFrame(() => {
    const { activeQuality, shownQuality, renderScale } = useSettings.getState()
    const card = cardTime.now?.read()
    if (card) {
      atFullPace.current()
      cardTime.now = null
      const next = activeQuality === shownQuality ? governor.current?.hear(card) : null
      if (next) return setAutoLevel(next)
    }
    if (!measured.ms) return // drawn slowly on purpose, which says nothing about the machine
    const next = governor.current?.frame(measured.ms, renderScale === 1)
    if (next) setAutoLevel(next)
  })

  return null
}
