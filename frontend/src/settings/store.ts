import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultChoices, type Choices } from './defaults'
import { guessLevel, highestLevel, readDevice } from './device'
import type { Level } from './levels'

interface Settings extends Choices {
  activeQuality: Level
  /** The level on screen; it lags behind activeQuality while the textures of a new one are fetched. */
  drawnQuality: Level
  /** Below 1 only when even Low is too slow; see LowResolution. */
  renderScale: number
  set(patch: Partial<Choices>): void
}

const inBrowser = typeof window !== 'undefined'
const device = inBrowser ? readDevice() : null
const autoStart: Level = device ? guessLevel(device) : 'medium'
export const autoHighest: Level = device ? highestLevel(device.renderer) : 'high'
const activeFor = (quality: Choices['quality']): Level => (quality === 'auto' ? autoStart : quality)
const defaults = defaultChoices(inBrowser && matchMedia('(prefers-reduced-motion: reduce)').matches)

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      ...defaults,
      activeQuality: activeFor(defaults.quality),
      drawnQuality: activeFor(defaults.quality),
      renderScale: 1,
      set: (patch) => set(patch.quality ? { ...patch, activeQuality: activeFor(patch.quality) } : patch),
    }),
    {
      name: 'tgw-settings',
      partialize: ({ activeQuality: _active, drawnQuality: _drawn, renderScale: _scale, set: _set, ...choices }) => choices,
      merge: (saved, current) => {
        const merged = { ...current, ...(saved as Partial<Choices> | undefined) }
        const level = activeFor(merged.quality)
        return { ...merged, activeQuality: level, drawnQuality: level }
      },
    },
  ),
)

/** Only Auto calls this, when measured frame time says so. */
export const setAutoLevel = (level: Level) =>
  useSettings.setState((s) => (s.quality === 'auto' ? { activeQuality: level } : s))

export const showLevel = (level: Level) => useSettings.setState({ drawnQuality: level })
