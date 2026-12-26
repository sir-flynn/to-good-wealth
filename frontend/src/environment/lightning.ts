import type { EnvironmentMoment } from './clock'
import { hash01, smoothstep } from './math'

const WINDOW_MS = 7_000
const RISE_MS = 260
const FADE_MS = 1_900

export interface Flash {
  strength: number
  azimuth: number
}

const DARK: Flash = { strength: 0, azimuth: 0 }

/** Distant sheet lightning: one slow swell at most in each window, never a flicker. */
export function flashAt(nowMs: number, seed: string, { weather, intensity }: EnvironmentMoment): Flash {
  if (weather !== 'storm') return DARK
  const index = Math.floor(nowMs / WINDOW_MS)
  const roll = hash01(`${seed}/flash/${index}`)
  if (roll > 0.75) return DARK
  const age = nowMs - index * WINDOW_MS - roll * 2_000
  if (age < 0) return DARK
  const strength = smoothstep(0, RISE_MS, age) * (1 - smoothstep(RISE_MS, RISE_MS + FADE_MS, age))
  return { strength: strength * intensity, azimuth: hash01(`${seed}/bearing/${index}`) * 2 - 0.5 }
}
