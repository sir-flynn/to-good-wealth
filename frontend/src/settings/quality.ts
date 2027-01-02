import { compact, withLightMaps } from './compact'
import type { Level } from './levels'
import { type Preset, PRESETS } from './presets'
import { hasLittleRoom, useSettings } from './store'

export { AutoQuality } from './AutoQuality'
export { LostContext } from './LostContext'
export { LowResolution } from './LowResolution'
export { type Preset, PRESETS } from './presets'

const { low, medium, high, ultra } = PRESETS
const FITTED = hasLittleRoom ? { low, medium: withLightMaps(medium), high: withLightMaps(high), ultra: withLightMaps(compact(ultra)) } : PRESETS

export const qualityOf = (level: Level): Preset => FITTED[level]

/** What the scene is made for, which follows the chosen level as soon as its textures are ready. */
export const useQuality = (): Preset => qualityOf(useSettings((s) => s.drawnQuality))

/** What is on the canvas, which is the level before for as long as the graphics card makes a new one ready. */
export const useShownQuality = (): Preset => qualityOf(useSettings((s) => s.shownQuality))
