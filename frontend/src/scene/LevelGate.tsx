import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { PRESETS, qualityOf } from '../settings/quality'
import { makeLevel, useSettings } from '../settings/store'
import { causewaysFor } from './board/causewaysFor'
import { gate } from './change/newcomers'
import { Understudy, understudy } from './change/understudy'
import { makeBeforehand } from './change/beforehand'
import { fetchFinish } from './effects/finishing'
import { oneAtATime } from './pace/backlog'
import { textureSet } from './textures/sets'

/** What has not come by then is waited for without holding up the pictures, as when there is no line. */
const LATE_MS = 10_000

/**
 * Moves the scene to the chosen level only once its pictures and finish have been fetched and its causeways laid, so the board never blinks
 * out. From then until ShaderWarmth has it ready, an understudy is on the canvas.
 */
export function LevelGate() {
  const wanted = useSettings(s => s.activeQuality)
  const gl = useThree(s => s.gl)
  const scene = useThree(s => s.scene)
  useEffect(() => {
    let current = true
    const begin = () => (gate.now && wanted !== useSettings.getState().drawnQuality ? oneAtATime(gl) : () => {})
    let settle = begin() // from now on, as making things takes the page's time
    const late = setTimeout(() => settle(), LATE_MS)
    const make = () => {
      const { drawnQuality, shownQuality } = useSettings.getState()
      if (!current || wanted === drawnQuality) return
      if (gate.now) understudy.now ??= new Understudy(gl, scene, qualityOf(shownQuality))
      makeLevel(wanted)
    }
    Promise.all([textureSet(PRESETS[wanted].surface), causewaysFor(PRESETS[wanted]), fetchFinish(PRESETS[wanted])])
      .then(([textures]) => {
        if (!current) return
        clearTimeout(late)
        settle()
        settle = begin()
        // whoever goes back to the level on the canvas finds it all there, and meanwhile the one that was left would still be made
        if (wanted !== useSettings.getState().shownQuality) return makeBeforehand(qualityOf(wanted), textures, () => current)
      })
      .then(make)
      .catch((error: unknown) => { if (current) console.warn('The board stays at its level:', error) })
      .finally(() => settle())
    return () => {
      current = false
      clearTimeout(late)
      settle()
    }
  }, [wanted, gl, scene])
  return null
}
