import { clamp01, smoothstep } from '../math'
import { FADE_MS, SPELL_MS, spellWeather, type Weather } from '../weather'

export interface GroundWater {
  /** 0 to 1: how wet every open surface is. It comes within seconds and goes well before the puddles do. */
  film: number
  /** 0 to 1: how far the puddles have risen out of the low spots. */
  depth: number
}

/** How much deeper a second of full rain leaves the puddles. */
const FILL: Partial<Record<Weather, number>> = { rain: 0.026, storm: 0.046 }
/** How much of a dry surface a second of full rain reaches. */
const SOAK: Partial<Record<Weather, number>> = { rain: 0.45, storm: 0.8 }
/** Seconds after the rain at which each starts to go and is gone. Both must be well inside one spell. */
const FILM_DRIES = [2, 30] as const
const POND_DRIES = [3, 46] as const
/** Two wet spells fill the puddles to the brim whatever was there before, so nothing earlier can matter. */
const REMEMBERED = 4

const isWet = (weather: Weather) => FILL[weather] !== undefined

/** The area under the first k of a smoothstep. */
const eased = (k: number) => k ** 3 - k ** 4 / 2

/** Seconds of full rain since a wet spell began, allowing for how it fades in and out. */
function rainSoFar(index: number, sinceMs: number, seed: string): number {
  const weather = spellWeather(index, seed)
  const fade = FADE_MS / 1000
  const since = sinceMs / 1000
  const lateBy = Math.max(0, since - (SPELL_MS / 1000 - fade)) / fade
  const lostEarly = spellWeather(index - 1, seed) === weather ? 0 : Math.min(since, fade) - fade * eased(Math.min(1, since / fade))
  // the fade out is the fade in run backwards, so what it loses is the mirror image too
  const lostLate = spellWeather(index + 1, seed) === weather ? 0 : fade * eased(lateBy)
  return since - lostEarly - lostLate
}

function after(start: GroundWater, index: number, sinceMs: number, seed: string): GroundWater {
  const weather = spellWeather(index, seed)
  if (!isWet(weather)) {
    const since = sinceMs / 1000
    return { film: start.film * (1 - smoothstep(...FILM_DRIES, since)), depth: start.depth * (1 - smoothstep(...POND_DRIES, since)) }
  }
  const rain = rainSoFar(index, sinceMs, seed)
  return { film: 1 - (1 - start.film) * Math.exp(-rain * SOAK[weather]!), depth: clamp01(start.depth + rain * FILL[weather]!) }
}

/**
 * The water lying about at a moment, as a pure function of wall clock and room code like the weather that brings it. A dry
 * spell always ends dry, so only the wet spells in a row leading up to now need to be added together.
 */
export function groundWaterAt(nowMs: number, seed: string): GroundWater {
  const index = Math.floor(nowMs / SPELL_MS)
  let first = index
  while (index - first < REMEMBERED && isWet(spellWeather(first - 1, seed))) first--
  let water: GroundWater = { film: 0, depth: 0 }
  for (let spell = first; spell < index; spell++) water = after(water, spell, SPELL_MS, seed)
  return after(water, index, nowMs - index * SPELL_MS, seed)
}
