import { useGame } from '../net/store'
import { useSettings } from '../settings/store'
import { CLEAR_WIND, dayAt, DUSK_T, environmentAt, type EnvironmentMoment, towardsDusk } from './clock'
import { type GroundWater, groundWaterAt } from './rainwater/groundWater'

const REUSE_MS = 4
const LOBBY_SEED = 'terrace'

export const environmentSeed = () => useGame.getState().state?.code ?? LOBBY_SEED

/** How far this player's own sky has gone from the table's hour, 0, to clear dusk, 1. Only a journey moves it, and puts it back. */
export const evening = { share: 0 }

const DRY: GroundWater = { film: 0, depth: 0 }

/**
 * The water lying about right now. The evening of a journey is a dry one: the drops are made to be seen from a seat at the table, and from
 * a hand's breadth away they are pits in the globe.
 */
export function getGroundWater(): GroundWater {
  if (!useSettings.getState().weather || evening.share >= 1) return DRY
  const { film, depth } = groundWaterAt(Date.now(), environmentSeed())
  return { film: film * (1 - evening.share), depth: depth * (1 - evening.share) }
}

let cached: EnvironmentMoment | null = null
let cachedAt = 0
let cachedFor: object | null = null
let cachedEvening = 0

/** The sky right now, with the player's settings applied. Cheap to call many times in a frame. */
export function getEnvironment(): EnvironmentMoment {
  const now = Date.now()
  const settings = useSettings.getState()
  if (cached && cachedFor === settings && cachedEvening === evening.share && Math.abs(now - cachedAt) < REUSE_MS) return cached
  const { sky, weather } = settings
  const moment = environmentAt(now, environmentSeed())
  const day = sky === 'dusk' ? dayAt(DUSK_T) : dayAt(moment.t)
  const table: EnvironmentMoment = weather ? { ...moment, ...day, lamps: Math.max(moment.lamps, day.lamps) } : { ...day, weather: 'clear', intensity: 1, wind: CLEAR_WIND }
  cached = towardsDusk(table, evening.share)
  cachedAt = now
  cachedFor = settings
  cachedEvening = evening.share
  return cached
}
