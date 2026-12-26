import { Color, Vector3 } from 'three'
import type { EnvironmentMoment } from './clock'
import { fract, lerp, smoothstep } from './math'
import { DAY_KEYS, type DayKey } from './palette'

export interface Look extends DayKey {
  cloud: number
  overcast: number
  mist: number
  rain: number
}

export const createLook = (): Look => ({
  t: 0,
  zenith: new Color(), middle: new Color(), horizon: new Color(), glow: new Color(), glowAmount: 0,
  deep: new Color(), distance: new Color(), ridgeNear: new Color(), ridgeFar: new Color(), ridgeFoot: new Color(), stars: 0,
  key: new Color(), keyPower: 0, keyFrom: new Vector3(), fill: new Color(), fillPower: 0, ambient: 0,
  cloud: 0, overcast: 0, mist: 0, rain: 0,
})

const COLOURS = ['zenith', 'middle', 'horizon', 'glow', 'deep', 'distance', 'ridgeNear', 'ridgeFar', 'ridgeFoot', 'key', 'fill'] as const
const AMOUNTS = ['glowAmount', 'stars', 'keyPower', 'fillPower', 'ambient'] as const

function blendDay(t: number, look: Look) {
  const after = DAY_KEYS.findIndex((key) => key.t > t)
  const next = DAY_KEYS[after === -1 ? 0 : after]
  const previous = DAY_KEYS.at(after === -1 ? -1 : after - 1)!
  const k = fract(t - previous.t) / fract(next.t - previous.t)
  for (const name of COLOURS) look[name].lerpColors(previous[name], next[name], k)
  for (const name of AMOUNTS) look[name] = lerp(previous[name], next[name], k)
  look.keyFrom.lerpVectors(previous.keyFrom, next.keyFrom, k).normalize()
  look.t = t
}

const WEATHERS = {
  clear: { cloud: 0.36, overcast: 0, mist: 0, rain: 0 },
  breeze: { cloud: 0.74, overcast: 0, mist: 0, rain: 0 },
  haze: { cloud: 0.2, overcast: 0.15, mist: 1, rain: 0 },
  rain: { cloud: 0.85, overcast: 0.6, mist: 0.5, rain: 0.6 },
  storm: { cloud: 1, overcast: 0.95, mist: 0.6, rain: 1 },
}

const grey = new Color()

/** Pulls a colour towards slate violet. Bright skies also darken; night keeps the light it has. */
function dull(colour: Color, amount: number) {
  const light = colour.r * 0.3 + colour.g * 0.59 + colour.b * 0.11
  const shade = 1 - 0.55 * smoothstep(0.05, 0.5, light)
  colour.lerp(grey.setRGB(0.86, 0.78, 1.12).multiplyScalar(light * shade), amount)
}

function applyWeather({ weather, intensity }: EnvironmentMoment, look: Look) {
  const calm = WEATHERS.clear
  const now = WEATHERS[weather]
  look.cloud = lerp(calm.cloud, now.cloud, intensity)
  look.overcast = now.overcast * intensity
  look.mist = now.mist * intensity
  look.rain = now.rain * intensity

  for (const name of ['zenith', 'middle', 'horizon', 'glow', 'key', 'distance'] as const) dull(look[name], look.overcast * 0.7)
  for (const name of ['ridgeNear', 'ridgeFar', 'ridgeFoot'] as const) look[name].lerp(look.horizon, look.mist * 0.45)
  look.glowAmount *= 1 - look.overcast * 0.6
  look.stars *= 1 - Math.max(look.overcast, look.mist * 0.7)
  look.keyPower *= 1 - look.overcast * 0.35
  look.fillPower *= 1 + look.overcast * 0.25
  look.ambient *= 1 + look.overcast * 0.2
}

export function sampleLook(moment: EnvironmentMoment, look: Look) {
  blendDay(moment.t, look)
  applyWeather(moment, look)
}
