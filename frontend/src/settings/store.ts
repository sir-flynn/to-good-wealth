import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultChoices, knownVisits, type Choices } from './defaults'
import { guessLevel, highestLevel, isCramped, readDevice } from './device'
import { LEVELS, stepLevel, type Level } from './levels'

interface Settings extends Choices {
  activeQuality: Level
  /** The level the scene is made for; it lags behind activeQuality while the textures of a new one are fetched. */
  drawnQuality: Level
  /** The level on the canvas; it lags behind drawnQuality while the graphics card makes the shaders of a new one. */
  shownQuality: Level
  /** Below 1 only when even Low is too slow; see LowResolution. */
  renderScale: number
  set(patch: Partial<Choices>): void
}

const inBrowser = typeof window !== 'undefined'
const device = inBrowser ? readDevice() : null
const autoStart: Level = device ? guessLevel(device) : 'medium'
export const autoHighest: Level = device ? highestLevel(device.renderer) : 'high'
export const hasLittleRoom = device !== null && isCramped(device)
const activeFor = (quality: Choices['quality']): Level => (quality === 'auto' ? autoStart : quality)
const defaults = defaultChoices(inBrowser && matchMedia('(prefers-reduced-motion: reduce)').matches)

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      ...defaults,
      activeQuality: activeFor(defaults.quality),
      drawnQuality: activeFor(defaults.quality),
      shownQuality: activeFor(defaults.quality),
      renderScale: 1,
      set: (patch) => set(patch.quality ? { ...patch, activeQuality: activeFor(patch.quality) } : patch),
    }),
    {
      name: 'tgw-settings',
      partialize: ({ activeQuality: _active, drawnQuality: _drawn, shownQuality: _shown, renderScale: _scale, set: _set, ...choices }) => choices,
      merge: (saved, current) => {
        const merged = { ...current, ...(saved as Partial<Choices> | undefined) }
        const level = activeFor(merged.quality)
        return { ...merged, townVisits: knownVisits(merged.townVisits), activeQuality: level, drawnQuality: level, shownQuality: level }
      },
    },
  ),
)

/** Only Auto calls this, when measured frame time says so. */
export const setAutoLevel = (level: Level) =>
  useSettings.setState((s) => (s.quality === 'auto' ? { activeQuality: level } : s))

/** After the graphics card has given up on the top level, which would only happen again. Remembered, so that a reload is safe too. */
export const leaveTopLevel = () => {
  const { quality, activeQuality, set } = useSettings.getState()
  const below = stepLevel(activeQuality, -1)
  if (activeQuality !== LEVELS.at(-1)) return
  if (quality === 'auto') setAutoLevel(below)
  else set({ quality: below })
}

/** Has the scene made for a level, which is shown once it is ready. */
export const makeLevel = (level: Level) => useSettings.setState({ drawnQuality: level })

export const showLevel = (level: Level) => useSettings.setState({ shownQuality: level })
