import { hash01, lerp, smoothstep } from './math'

export type Weather = 'clear' | 'breeze' | 'haze' | 'rain' | 'storm'

export interface WeatherMoment {
  weather: Weather
  intensity: number
  wind: number
}

export const SPELL_MS = 48_000
export const FADE_MS = 8_000
const CALM_WIND = 0.12

const CHANCES: [Weather, number][] = [['clear', 0.4], ['breeze', 0.27], ['haze', 0.16], ['rain', 0.14], ['storm', 0.03]]
const WIND: Record<Weather, number> = { clear: 0.16, breeze: 0.6, haze: 0.05, rain: 0.4, storm: 0.9 }

export function spellWeather(index: number, seed: string): Weather {
  let roll = hash01(`${seed}/weather/${index}`)
  for (const [weather, chance] of CHANCES) {
    if (roll < chance) return weather
    roll -= chance
  }
  return 'clear'
}

/**
 * The sky moves through spells of weather. A spell fades to nothing at both ends, so the kind only
 * ever changes while it has no visible effect; two alike in a row run together without a dip.
 */
export function weatherAt(nowMs: number, seed: string): WeatherMoment {
  const index = Math.floor(nowMs / SPELL_MS)
  const since = nowMs - index * SPELL_MS
  const weather = spellWeather(index, seed)
  const fadeIn = spellWeather(index - 1, seed) === weather ? 1 : smoothstep(0, FADE_MS, since)
  const fadeOut = spellWeather(index + 1, seed) === weather ? 1 : smoothstep(0, FADE_MS, SPELL_MS - since)
  const intensity = Math.min(fadeIn, fadeOut)
  return { weather, intensity, wind: lerp(CALM_WIND, WIND[weather], intensity) }
}
