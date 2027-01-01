import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { CardTime, cardTime } from '../scene/pace/CardTime'
import { measured, whenJudgedAgain } from '../scene/pace/FrameTimes'
import { keepMoving } from '../scene/pace/leases'
import { useDots } from '../scene/stage/thrift'
import { whenForgotten } from './fewerDots'
import { Governor, HOLDS_MS } from './governor'
import type { Level } from './levels'
import { qualityOf } from './quality'
import { canvasRatio } from './resolution'
import { autoGuess, autoHighest, learn, setAutoLevel, timesAutoFailed, useSettings } from './store'

/** What a picture still takes, beside all of it, however few its dots are. */
const FIXED = 0.2
/** A card that has not said how long it took after so many pictures never will. */
const GIVEN_UP_AFTER = 300
/** A screen with fewer dots than this along a point of the page has next to none to give up, and is judged like any other. */
const DENSE = 1.2

/** How many dots there are for each point of the page, along a side, where nothing has been let go of. */
const dense = (level: Level) => canvasRatio(qualityOf(level), innerWidth, innerHeight, devicePixelRatio)

/** Mounted inside the Canvas: while quality is Auto, steps it on measured frame time. */
export function AutoQuality() {
  const auto = useSettings((s) => s.quality === 'auto')
  return auto ? <Measure /> : null
}

function Measure() {
  const gl = useThree((s) => s.gl)
  const governor = useRef<Governor>(null)
  const atFullPace = useRef(() => {})
  const trial = useRef<CardTime>(null)
  const asked = useRef(0)

  useEffect(() => {
    governor.current = new Governor(useSettings.getState().activeQuality, autoHighest, autoGuess, timesAutoFailed)
    governor.current.onLearn = learn
    const pause = () => governor.current?.pause()
    let tried: Level | null = null
    const stopTrial = () => {
      atFullPace.current()
      trial.current?.stop()
      if (cardTime.now === trial.current) cardTime.now = null
      trial.current = null
    }
    // Each level is tried out as soon as it is on the canvas, which is behind the first page for the first one. At full pace, since a card
    // that has little to do also takes its time.
    const tryOut = () => {
      const { shownQuality } = useSettings.getState()
      pause()
      if (shownQuality === tried) return
      stopTrial()
      tried = shownQuality
      trial.current = new CardTime(gl.getContext() as WebGL2RenderingContext)
      if (trial.current.over) return
      cardTime.now?.stop()
      asked.current = 0
      cardTime.now = trial.current
      atFullPace.current = keepMoving('trial of a level')
    }
    const stops = [whenJudgedAgain(tryOut), whenForgotten(() => {
      governor.current?.settle()
      if (!trial.current) return
      tried = null // half of it was measured with fewer dots
      tryOut()
    })]
    document.addEventListener('visibilitychange', pause)
    return () => {
      for (const stop of stops) stop()
      stopTrial()
      document.removeEventListener('visibilitychange', pause)
    }
  }, [gl])

  useFrame(() => {
    const { activeQuality, shownQuality, renderScale } = useSettings.getState()
    const { kept, settling } = useDots.getState()
    const ratio = shownQuality === 'low' ? 1 : dense(shownQuality)
    const card = trial.current?.read() ?? null
    if (card !== null || (trial.current && ++asked.current > GIVEN_UP_AFTER)) {
      atFullPace.current()
      trial.current?.stop()
      cardTime.now = trial.current = null
    }
    if (card !== null) {
      const fewest = ratio > 1 && shownQuality !== 'ultra' ? FIXED + (1 - FIXED) / (ratio * kept) ** 2 : 1 // of what it takes now, once every dot is gone that can go
      const next = activeQuality === shownQuality ? governor.current?.hear(card * fewest) : null
      if (next) return setAutoLevel(next)
    }
    if (!measured.ms) return // drawn slowly on purpose, which says nothing about the machine
    const next = governor.current?.frame(measured.ms, renderScale * kept === 1, settling ? Infinity : ratio >= DENSE ? HOLDS_MS : undefined)
    if (next) setAutoLevel(next)
  })

  return null
}
