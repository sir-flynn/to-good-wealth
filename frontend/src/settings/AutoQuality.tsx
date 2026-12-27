import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Governor } from './governor'
import { autoHighest, setAutoLevel, useSettings } from './store'

/** Mounted inside the Canvas: while quality is Auto, steps it on measured frame time. */
export function AutoQuality() {
  const auto = useSettings((s) => s.quality === 'auto')
  return auto ? <Measure /> : null
}

function Measure() {
  const governor = useRef<Governor>(null)
  const last = useRef(0)

  useEffect(() => {
    governor.current = new Governor(useSettings.getState().activeQuality, autoHighest)
    const onVisibility = () => {
      last.current = 0
      governor.current?.pause()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useFrame(() => {
    const now = performance.now()
    const delta = last.current ? now - last.current : 0
    last.current = now
    if (document.hidden || !delta) return
    const next = governor.current?.frame(delta, useSettings.getState().renderScale === 1)
    if (next) setAutoLevel(next)
  })

  return null
}
