import { useEffect } from 'react'
import { PRESETS } from '../settings/quality'
import { showLevel, useSettings } from '../settings/store'
import { causewaysFor } from './board/causewaysFor'
import { fetchFinish } from './effects/finishing'
import { textureSet } from './textures/sets'

/** Moves the scene to the chosen level only once its pictures and finish have been fetched and its causeways laid, so the board never blinks out. */
export function LevelGate() {
  const wanted = useSettings(s => s.activeQuality)
  useEffect(() => {
    let current = true
    const show = () => { if (current) showLevel(wanted) }
    Promise.all([textureSet(PRESETS[wanted].surface), causewaysFor(PRESETS[wanted]), fetchFinish(PRESETS[wanted])]).then(show, () => {}) // offline: stay as we are
    return () => { current = false }
  }, [wanted])
  return null
}
