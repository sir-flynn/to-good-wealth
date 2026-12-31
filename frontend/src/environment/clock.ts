import { clamp01, fract, hash01, lerp, smoothstep } from './math'
import { weatherAt, type Weather } from './weather'

export type { Weather } from './weather'
export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night'
export type Direction = [x: number, y: number, z: number]

export interface EnvironmentMoment {
  t: number
  phase: DayPhase
  sunDir: Direction
  lamps: number
  weather: Weather
  intensity: number
  wind: number
}

export const DAY_MS = 90_000
/** The signature moment from the approved picture, half an hour after sunset. */
export const DUSK_T = 0.64
/** A light breeze, for a sky without weather. */
export const CLEAR_WIND = 0.16

const DAY_FROM = 0.16
const DUSK_FROM = 0.42
const NIGHT_FROM = 0.76

const SUNRISE = 0.04
const DAYLIGHT = 0.5
const NOON_HEIGHT = 0.9
const NIGHT_DEPTH = 0.6
const EAST = 0.8
const WEST = -Math.atan(0.55)
const WEST_UNTIL = 0.7

function phaseAt(t: number): DayPhase {
  if (t < DAY_FROM) return 'dawn'
  if (t < DUSK_FROM) return 'day'
  return t < NIGHT_FROM ? 'dusk' : 'night'
}

/** Rises on the right of the opening view and sets on the left, where its glow lingers through dusk. */
function sunDirection(t: number): Direction {
  const u = fract(t - SUNRISE)
  const up = u < DAYLIGHT
  const height = up
    ? Math.sin((u / DAYLIGHT) * Math.PI) * NOON_HEIGHT
    : -Math.sin(((u - DAYLIGHT) / (1 - DAYLIGHT)) * Math.PI) * NIGHT_DEPTH
  const azimuth = up ? lerp(EAST, WEST, u / DAYLIGHT) : lerp(WEST, EAST, smoothstep(WEST_UNTIL, 1, u))
  return [Math.sin(azimuth) * Math.cos(height), Math.sin(height), -Math.cos(azimuth) * Math.cos(height)]
}

export function dayAt(t: number): Pick<EnvironmentMoment, 't' | 'phase' | 'sunDir' | 'lamps'> {
  const lamps = t < 0.5 ? 1 - smoothstep(0.05, 0.14, t) : smoothstep(0.5, 0.59, t)
  return { t, phase: phaseAt(t), sunDir: sunDirection(t), lamps }
}

/** The same moment with its sky a share of the way, 0 to 1, to clear dusk. The day passes through the hours between, and the weather fades. */
export function towardsDusk(moment: EnvironmentMoment, share: number): EnvironmentMoment {
  if (share <= 0) return moment
  const dusk = dayAt(DUSK_T)
  if (share >= 1) return { ...dusk, weather: 'clear', intensity: 1, wind: CLEAR_WIND }
  return {
    ...dayAt(lerp(moment.t, DUSK_T, share)),
    lamps: lerp(moment.lamps, dusk.lamps, share),
    weather: moment.weather,
    intensity: moment.intensity * (1 - share),
    wind: lerp(moment.wind, CLEAR_WIND, share),
  }
}

export const timeOfDay = (nowMs: number, seed: string) => fract(nowMs / DAY_MS + hash01(`${seed}/day`))

/** The whole sky as a pure function of wall clock and room code, so every player sees the same one. */
export function environmentAt(nowMs: number, seed: string): EnvironmentMoment {
  const day = dayAt(timeOfDay(nowMs, seed))
  const weather = weatherAt(nowMs, seed)
  const gloom = weather.weather === 'storm' ? 0.8 : weather.weather === 'rain' ? 0.45 : 0
  return { ...day, ...weather, lamps: clamp01(Math.max(day.lamps, gloom * weather.intensity)) }
}
