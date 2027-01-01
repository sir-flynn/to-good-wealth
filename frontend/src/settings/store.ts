import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultChoices, knownVisits, type Choices } from './defaults'
import { guessLevel, highestLevel, isCramped, readDevice } from './device'
import { forgetDots } from './fewerDots'
import { keep, learnSlow, learnSmooth, nothingLearnt, recall, startingLevel, timesTooSlow } from './learnt'
import { LEVELS, stepLevel, type Level, type Quality } from './levels'

interface Settings extends Choices {
  activeQuality: Level
  /** The level the scene is made for; it lags behind activeQuality while the textures of a new one are fetched. */
  drawnQuality: Level
  /** The level on the canvas; it lags behind drawnQuality while the graphics card makes the shaders of a new one. */
  shownQuality: Level
  /** Below 1 only when even Low is too slow; see LowResolution. What other levels let go of is in scene/stage/thrift. */
  renderScale: number
  /** The player has said whether anything may move. Until then the system is asked each time, and what it says is not kept. */
  choseMotion: boolean
  set(patch: Partial<Choices>): void
}

const inBrowser = typeof window !== 'undefined'
const device = inBrowser ? readDevice() : null
/** What Auto would begin with if it had never been here before. */
export const autoGuess: Level = device ? guessLevel(device) : 'medium'
export const autoHighest: Level = device ? highestLevel(device.renderer) : 'high'
let learnt = device ? recall(device.renderer) : nothingLearnt('')
/** How large a picture of this window is. */
const pixels = () => (inBrowser ? innerWidth * innerHeight * devicePixelRatio ** 2 : 0)
const autoStart = () => startingLevel(autoGuess, autoHighest, learnt, pixels(), Date.now())
export const timesAutoFailed = (level: Level) => timesTooSlow(learnt, level, pixels(), Date.now())

/** Auto has found out whether this device copes with a level, and begins there the next time. */
export function learn(level: Level, copes: boolean) {
  learnt = (copes ? learnSmooth : learnSlow)(learnt, level, pixels(), Date.now())
  keep(learnt)
}

export const hasLittleRoom = device !== null && isCramped(device)
const activeFor = (quality: Choices['quality']): Level => (quality === 'auto' ? autoStart() : quality)
const defaults = defaultChoices(inBrowser && matchMedia('(prefers-reduced-motion: reduce)').matches)

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      ...defaults,
      activeQuality: activeFor(defaults.quality),
      drawnQuality: activeFor(defaults.quality),
      shownQuality: activeFor(defaults.quality),
      renderScale: 1,
      choseMotion: false,
      set: (patch) => set({ ...patch, ...(patch.quality && { activeQuality: activeFor(patch.quality) }), ...(patch.reducedMotion !== undefined && { choseMotion: true }) }),
    }),
    {
      name: 'tgw-settings',
      partialize: ({ activeQuality: _active, drawnQuality: _drawn, shownQuality: _shown, renderScale: _scale, set: _set, reducedMotion, choseMotion, ...choices }) => ({ ...choices, ...(choseMotion && { reducedMotion, choseMotion }) }),
      merge: (saved, current) => {
        const { reducedMotion, choseMotion, ...kept } = (saved ?? {}) as Partial<Choices & Pick<Settings, 'choseMotion'>>
        const chose = choseMotion || reducedMotion === true // for everybody who had never chosen, older versions kept a false
        const merged = { ...current, ...kept, ...(chose && { reducedMotion, choseMotion: true }) }
        const level = activeFor(merged.quality)
        return { ...merged, townVisits: knownVisits(merged.townVisits), activeQuality: level, drawnQuality: level, shownQuality: level }
      },
    },
  ),
)

/** The player asks for a level or for Auto, which may be what they have already: then only the dots come back, and Auto goes on from where it is. */
export function chooseLevel(quality: Quality) {
  const now = useSettings.getState()
  if (quality !== now.quality) now.set({ quality })
  forgetDots()
}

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
