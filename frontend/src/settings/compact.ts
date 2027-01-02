import type { Preset } from './quality'

const DENSITY = 2
const SHADOWS = 2048

/** A level cut down to the memory of a phone or a tablet: as rich, but drawn less finely than a small screen could show anyway. */
export const compact = (preset: Preset): Preset => ({
  ...preset,
  dpr: [preset.dpr[0], Math.min(preset.dpr[1], DENSITY)],
  samples: 4,
  shadows: preset.shadows && (preset.shadows > SHADOWS ? SHADOWS : preset.shadows),
  towns: preset.towns === 'ultra' ? 'high' : preset.towns,
})

/** The maps of the real world take four times less memory like this, at any level, and places far off are drawn as a phone can. */
export const withLightMaps = (preset: Preset): Preset => ({ ...preset, maps: 'light', place: 'phone' })
