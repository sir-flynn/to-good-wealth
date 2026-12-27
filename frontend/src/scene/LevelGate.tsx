import { useEffect } from 'react'
import { PRESETS } from '../settings/quality'
import { showLevel, useSettings } from '../settings/store'
import { textureSet } from './textures/sets'

/** Moves the scene to the chosen level only once its pictures have been fetched, so the board never blinks out. */
export function LevelGate() {
  const wanted = useSettings(s => s.activeQuality)
  useEffect(() => {
    let current = true
    const show = () => { if (current) showLevel(wanted) }
    textureSet(PRESETS[wanted].surface).then(show, () => {}) // offline: stay as we are
    return () => { current = false }
  }, [wanted])
  return null
}
