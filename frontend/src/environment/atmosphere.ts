import { Color, Vector2, Vector3 } from 'three'
import type { EnvironmentMoment } from './clock'
import type { Flash } from './lightning'
import { createLook, sampleLook } from './look'
import { fract, lerp } from './math'
import { createRidgeTexture } from './ridges'

/** Overall sky brightness, matched to the approved picture. */
export const SKY_BOOST = 0.66

export const look = createLook()

const amount = () => ({ value: 0 })

/** Uniforms shared by reference between the sky, shore, water and rain, written once a frame. */
export const uniforms = {
  zenith: { value: look.zenith }, middle: { value: look.middle }, horizon: { value: look.horizon }, glow: { value: look.glow },
  ridgeNear: { value: look.ridgeNear }, ridgeFar: { value: look.ridgeFar }, ridgeFoot: { value: look.ridgeFoot },
  deep: { value: look.deep }, far: { value: look.distance }, sparkle: { value: new Color() },
  glowDir: { value: new Vector3() }, sunDir: { value: new Vector3() }, moonDir: { value: new Vector3() }, flashDir: { value: new Vector3() },
  keyFrom: { value: look.keyFrom }, bounce: { value: new Color() },
  drift: { value: new Vector2() }, flow: { value: new Vector2() },
  glowAmount: amount(), stars: amount(), cloud: amount(), overcast: amount(), mist: amount(), rain: amount(),
  flash: amount(), wind: amount(), skyTime: amount(), lamps: amount(),
  ridges: { value: createRidgeTexture() },
}

const MOONRISE = 0.7
const MOONLIGHT = 0.32

function placeMoon(t: number) {
  const u = fract(t - MOONRISE) / MOONLIGHT
  const height = u < 1 ? Math.sin(u * Math.PI) * 0.42 : -0.2
  const azimuth = lerp(0.75, 0.2, Math.min(u, 1))
  uniforms.moonDir.value.set(Math.sin(azimuth) * Math.cos(height), Math.sin(height), -Math.cos(azimuth) * Math.cos(height))
}

function placeSparkle() {
  const sun = Math.max(0, uniforms.sunDir.value.y + 0.03) * 12
  const moon = Math.max(0, uniforms.moonDir.value.y) * 3
  const strength = sun > 0 ? Math.min(0.65, sun) : Math.min(0.55, moon)
  uniforms.sparkle.value.copy(look.key).multiplyScalar(strength * (1 - Math.max(look.overcast, look.mist * 0.7)))
}

/** Pale violet stone, and how much of what lies underfoot is stone rather than water. */
const STONE = new Color(0.4, 0.31, 0.38)
const PAVED = 0.32

/** What the lit terrace sends back up. */
function placeBounce() {
  uniforms.bounce.value.copy(look.key).multiplyScalar(look.keyPower * Math.max(0, look.keyFrom.y)).multiply(STONE).multiplyScalar(PAVED)
}

export function updateAtmosphere(moment: EnvironmentMoment, flash: Flash, seconds: number) {
  sampleLook(moment, look)
  const { sunDir, glowDir, flashDir, drift, flow } = uniforms
  sunDir.value.set(...moment.sunDir)
  glowDir.value.set(moment.sunDir[0], 0, moment.sunDir[2]).normalize()
  flashDir.value.set(Math.sin(flash.azimuth), 0, -Math.cos(flash.azimuth))
  placeMoon(moment.t)
  placeSparkle()
  placeBounce()

  uniforms.skyTime.value += seconds
  drift.value.x += seconds * (0.006 + 0.03 * moment.wind)
  flow.value.x += seconds * (0.05 + 0.75 * moment.wind)
  flow.value.y += seconds * (0.03 + 0.4 * moment.wind)

  uniforms.flash.value = flash.strength
  uniforms.lamps.value = moment.lamps
  uniforms.wind.value = moment.wind
  for (const name of ['glowAmount', 'stars', 'cloud', 'overcast', 'mist', 'rain'] as const) uniforms[name].value = look[name]
}
