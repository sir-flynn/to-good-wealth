import { compact, withLightMaps } from './compact'
import { type Preset, PRESETS } from './presets'
import { hasLittleRoom, useSettings } from './store'

export { AutoQuality } from './AutoQuality'
export { LostContext } from './LostContext'
export { LowResolution } from './LowResolution'
export { type Preset, PRESETS } from './presets'

const { low, medium, high, ultra } = PRESETS
const FITTED = hasLittleRoom ? { low, medium: withLightMaps(medium), high: withLightMaps(high), ultra: withLightMaps(compact(ultra)) } : PRESETS

/** What the scene is drawn with, which follows the chosen level as soon as its textures are ready. */
export const useQuality = (): Preset => FITTED[useSettings((s) => s.drawnQuality)]
