export type Mood = 'dusk' | 'day'

/** The light of an hour. Its colours were read from the skies of photographs: a bright spring noon and a clear dusk. */
export interface Light {
  top: string
  mid: string
  low: string
  cloud: string
  cloudy: number
  sun: string
  power: number
  /** Where the sun stands: east, up and south. */
  from: readonly [x: number, y: number, z: number]
  /** How strongly the sky lights things, and what the ground throws back. */
  sky: number
  ground: string
  fog: string
  /** 1 when the lamps are on, and less while it is still light. */
  lit: number
  exposure: number
  /** The sky as windows show it. */
  window: string
  /** How grey the sky is in reflections, and in its light from above. */
  grey: number
  pale: number
  /** On the maps: where the sun stands, east and north, and how strongly it shows a slope. */
  relief: readonly [x: number, y: number, strength: number]
}

export const MOODS: Record<Mood, Light> = {
  day: {
    top: '#2c5fae', mid: '#5f96d2', low: '#bcd2e4', cloud: '#ffffff', cloudy: 0.47, sun: '#fff0d8', power: 5.4, from: [-0.5, 0.5, 0.62], sky: 0.6, ground: '#7c7a5c',
    fog: '#b4c6d8', lit: 0, exposure: 1.15, window: '#7ea6cf', grey: 0.45, pale: 0.6, relief: [-0.5, 0.62, 0.5],
  },
  dusk: {
    top: '#251b50', mid: '#7a4f86', low: '#e08a4c', cloud: '#e58a78', cloudy: 0.5, sun: '#ff9550', power: 2.3, from: [-0.85, 0.15, -0.35], sky: 0.95, ground: '#33293c',
    fog: '#86658f', lit: 1, exposure: 1.62, window: '#a97f9f', grey: 0.28, pale: 0.35, relief: [-0.85, -0.35, 0.42],
  },
}
