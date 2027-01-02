import { type Light, MOODS } from './moods'
import { sunAt } from './sun'

/** The hours a place may be seen at. All are the brand's evening: before it, in it, and after it. */
export type Hour = 'golden' | 'dusk' | 'blue'

/** What a place says of its own light. */
export interface Air {
  hour: Hour
  /** The day of the year, 1 to 366, which with the latitude says where the sun goes down. */
  day: number
  /** Sunrise in place of sunset. */
  morning?: boolean
  /** Degrees the sun stands high, in place of what is usual for the hour. */
  up?: number
  /** How thick the haze lies: 1 as usual, 0.4 for dry clear air, 3 for a wet or dusty country. */
  haze?: number
  /** Anything of the hour's light that is otherwise here. */
  change?: Partial<Light>
}

const { dusk } = MOODS
export const HOURS: Record<Hour, Light & { up: number }> = {
  golden: {
    ...dusk, up: 8, top: '#40489a', mid: '#b184a6', low: '#f3ab62', cloud: '#f8c49c', cloudy: 0.52, sun: '#ffb571', power: 3.9, sky: 0.9, ground: '#54473f',
    fog: '#bd97a0', lit: 0.8, exposure: 1.3, window: '#cba6ac', grey: 0.34, pale: 0.5,
  },
  dusk: {
    ...dusk, up: 6, top: '#23275f', mid: '#76629c', low: '#ec9a62', cloud: '#ec9f88', sun: '#ffa05c', power: 2.6, ground: '#38313d', fog: '#8d7196', exposure: 1.5, window: '#a48aa8',
  },
  blue: {
    ...dusk, up: 9, top: '#14123c', mid: '#443b7c', low: '#c8707c', cloud: '#7d5590', cloudy: 0.5, sun: '#b98fc4', power: 0.7, sky: 0.8, ground: '#1f1b31',
    fog: '#594a80', exposure: 1.95, window: '#5f5590', grey: 0.24, pale: 0.3,
  },
}

/** The light of a place built by hand, at the latitude where it stands. By day it is seen only by those who check its shape. */
export function lightOf(air: Air | undefined, lat: number, mood: 'dusk' | 'day'): Light {
  if (!air || mood === 'day') return { ...MOODS[mood], ...(air && mood === 'day' && { from: sunAt(lat, 172, Math.min(52, 85 - Math.abs(lat)), false) }) }
  const { up, ...light } = HOURS[air.hour]
  const from = sunAt(lat, air.day, air.up ?? up, air.morning)
  return { ...light, from, relief: [from[0], -from[2], light.relief[2]], ...air.change }
}
