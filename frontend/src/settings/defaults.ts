import type { Quality } from './levels'

export type SkyMode = 'cycle' | 'dusk'

/** What the player chooses and the browser remembers. */
export interface Choices {
  quality: Quality
  sky: SkyMode
  weather: boolean
  reducedMotion: boolean
  master: number
  music: number
  musicOn: boolean
  ambience: number
  effects: number
  muted: boolean
}

export const defaultChoices = (prefersReducedMotion: boolean): Choices => ({
  quality: 'auto',
  sky: prefersReducedMotion ? 'dusk' : 'cycle',
  weather: !prefersReducedMotion,
  reducedMotion: prefersReducedMotion,
  master: 0.9,
  music: 0.7,
  musicOn: true,
  ambience: 0.7,
  effects: 0.9,
  muted: false,
})
