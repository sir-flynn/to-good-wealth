import type { Quality } from './levels'

export type SkyMode = 'cycle' | 'dusk'

/** Whose changes the camera may go to see in the towns. */
export const TOWN_VISITS = ['all', 'mine', 'none'] as const

/** What the player chooses and the browser remembers. */
export interface Choices {
  quality: Quality
  sky: SkyMode
  weather: boolean
  reducedMotion: boolean
  /** Whose changes the camera goes to see in the towns. */
  townVisits: (typeof TOWN_VISITS)[number]
  /** Journeys to real places may begin by themselves. */
  journeys: boolean
  /** Maps of the real world may be fetched at all. */
  world: boolean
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
  townVisits: 'all',
  journeys: true,
  world: true,
  master: 0.9,
  music: 0.7,
  musicOn: true,
  ambience: 0.7,
  effects: 0.9,
  muted: false,
})

/** Whatever a browser has kept, from this version or another, as something that is known here. */
export const knownVisits = (kept: unknown) => TOWN_VISITS.find((each) => each === kept) ?? defaultChoices(false).townVisits
