import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { measured } from '../scene/pace/FrameTimes'
import { Governor } from './governor'
import { autoHighest, setAutoLevel, useSettings } from './store'

/** Mounted inside the Canvas: while quality is Auto, steps it on measured frame time. */
export function AutoQuality() {
  const auto = useSettings((s) => s.quality === 'auto')
  return auto ? <Measure /> : null
}

function Measure() {
  const governor = useRef<Governor>(null)

  useEffect(() => {
    governor.current = new Governor(useSettings.getState().activeQuality, autoHighest)
    const onVisibility = () => governor.current?.pause()
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useFrame(() => {
    if (!measured.ms) return // drawn slowly on purpose, which says nothing about the machine
    const next = governor.current?.frame(measured.ms, useSettings.getState().renderScale === 1)
    if (next) setAutoLevel(next)
  })

  return null
}
