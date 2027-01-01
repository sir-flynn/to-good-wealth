import { Color, MathUtils, Vector3 } from 'three'
import { RELIEF } from '../globe/enamel'
import { hazeAt } from '../places/light/haze'
import { type Light, MOODS } from '../places/light/moods'
import type { PlanetUniforms } from './planet'

const ease = (t: number) => t * t * (3 - 2 * t)
/** 0 further off than `far` metres, 1 nearer than `close`, evenly on the scale of the zoom. */
export const near = (metres: number, far: number, close: number) => ease(MathUtils.clamp(Math.log(far / metres) / Math.log(far / close), 0, 1))

const lit = (colour: string, strength: number) => new Color(colour).multiplyScalar(strength)

/** From far off, whichever hour it is at the place. */
const HIGH = {
  sun: new Vector3(-0.84, 0.34, 0.1).normalize(), sunCol: lit('#ffb987', 1.75), sky: lit('#8a72cc', 0.27), soil: lit('#3a2f55', 0.12),
  exposure: 1.25, fog: new Color('#7f88b4'), air: lit('#8f86d0', 0.5),
}
/** The brand's dusk as the planet takes it, fitted against the place so that the two match where they meet. `lamps` are those of its towns: from high up, lower down, and beside it. */
const DUSK = { sky: lit('#b592b4', 0.58), soil: lit('#2c2438', 0.45), lamps: [1.7, 0.42, 1.1], bump: 1.5 } as const
type Around = Record<'sunCol' | 'sky' | 'soil' | 'fog', Color> & { sun: Vector3; exposure: number; lamps: readonly number[]; bump: number }
const known = new WeakMap<Light, Around>()

/** How many times as strong one light is as the dusk, colour by colour. */
const beside = (colour: string, strength: number, dusk: string, usual: number) => {
  const [now, then] = [lit(colour, strength), lit(dusk, usual)]
  return new Color(now.r / then.r, now.g / then.g, now.b / then.b)
}

/** What the planet takes of a place's own evening. */
function around(light: Light): Around {
  const found = known.get(light)
  if (found) return found
  const { dusk } = MOODS
  const made: Around = {
    ...DUSK, sun: new Vector3(...light.from).normalize(), sunCol: lit(light.sun, light.power / Math.PI), fog: new Color(light.fog), exposure: light.exposure,
    sky: DUSK.sky.clone().multiply(beside(light.mid, light.sky, dusk.mid, dusk.sky)), soil: DUSK.soil.clone().multiply(beside(light.ground, light.sky, dusk.ground, dusk.sky)),
  }
  known.set(light, made)
  return made
}

/** How many times too high the land stands: as on a made globe from afar, less and less on the way, and true at the place. */
export const reliefAt = (metres: number) => 1 + (RELIEF - 1) * (0.8 * (1 - near(metres, 3e6, 4.5e5)) + 0.2 * (1 - near(metres, 9e5, 9e3)))

/**
 * Sets the planet's light for a distance, and how much of a made thing it still is. The sea turns real first, then the land and last the
 * brass lines: all at once, it looked like a grey wash. `key` is the board's own light in the axes of the place.
 */
export function lightPlanet(uniforms: PlanetUniforms, metres: number, height: number, light: Light, key: Vector3) {
  const place = around(light)
  const { lerp } = MathUtils
  const down = near(metres, 1.5e5, 4e3)
  const mixed = (name: 'sunCol' | 'sky' | 'soil' | 'fog', to: { value: Color }) => to.value.copy(HIGH[name]).lerp(place[name], down)
  uniforms.uSun.value.copy(HIGH.sun).lerp(place.sun, near(metres, 2.5e6, 2.5e4)).normalize()
  mixed('sunCol', uniforms.uSunCol)
  mixed('sky', uniforms.uSkyCol)
  mixed('soil', uniforms.uSoil)
  mixed('fog', uniforms.uFog)
  uniforms.uAir.value.copy(HIGH.air)
  uniforms.uKey.value.copy(key)
  uniforms.uExposure.value = lerp(HIGH.exposure, place.exposure, down) * (1 + 0.42 * near(metres, 7e5, 1.2e5) * (1 - near(metres, 2.2e4, 4.5e3)))
  const [high, low, close] = place.lamps
  uniforms.uNight.value = lerp(lerp(high, low, near(metres, 1.6e6, 7e4)), close, near(metres, 1.4e4, 5e3))

  uniforms.uReal.value = near(metres, 6.4e6, 1.1e6)
  uniforms.uSeaReal.value = near(metres, 6.4e6, 2.1e6)
  uniforms.uLandReal.value = near(metres, 4.4e6, 1.1e6)
  uniforms.uWire.value = 0.85 * (1 - near(metres, 1.9e6, 6e5))
  uniforms.uViolet.value = 1 - near(metres, 9e5, 3e4)
  uniforms.uRim.value = near(metres, 6e6, 2.5e6) * (1 - near(metres, 9e5, 2e5))
  uniforms.uClouds.value = (1 - near(metres, 2.6e6, 7e5)) * 0.8
  uniforms.uHome.value = near(metres, 4.5e4, 9e3)
  uniforms.uGrain.value = lerp(0.6, 1.9, near(metres, 1.2e5, 6e3))

  const rise = reliefAt(metres)
  uniforms.uRise.value = rise
  uniforms.uBump.value = Math.max(rise * 1.05, place.bump)
  const [from, whole] = hazeAt(height)
  uniforms.uFogAt.value.set(from, whole, near(metres, 3e5, 3e4))
}
