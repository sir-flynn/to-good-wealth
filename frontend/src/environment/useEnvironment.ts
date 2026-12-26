import { useGame } from '../net/store'
import { useSettings } from '../settings/store'
import { dayAt, DUSK_T, environmentAt, type EnvironmentMoment } from './clock'

const REUSE_MS = 4
const LOBBY_SEED = 'terrace'

export const environmentSeed = () => useGame.getState().state?.code ?? LOBBY_SEED

let cached: EnvironmentMoment | null = null
let cachedAt = 0
let cachedFor: object | null = null

/** The sky right now, with the player's settings applied. Cheap to call many times in a frame. */
export function getEnvironment(): EnvironmentMoment {
  const now = Date.now()
  const settings = useSettings.getState()
  if (cached && cachedFor === settings && Math.abs(now - cachedAt) < REUSE_MS) return cached
  const { sky, weather } = settings
  const moment = environmentAt(now, environmentSeed())
  const day = sky === 'dusk' ? dayAt(DUSK_T) : dayAt(moment.t)
  cached = weather ? { ...moment, ...day, lamps: Math.max(moment.lamps, day.lamps) } : { ...day, weather: 'clear', intensity: 1, wind: 0.16 }
  cachedAt = now
  cachedFor = settings
  return cached
}
