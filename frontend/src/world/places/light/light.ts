import { Color, DirectionalLight, Fog, HemisphereLight, PointLight, Scene, Vector3, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import type { PlaceDetail } from '../detail'
import { createDome } from './dome'
import { hazeAt } from './haze'
import type { Light, Mood } from './moods'
import { createReflector } from './reflections'

/** A lamp strong enough to light the walls round it: where it hangs, its power, and its reach in metres. */
export interface Pool { at: readonly [x: number, y: number, z: number]; power: number; reach: number }

/** What a place's light needs to know of it. Metres on the map. */
export interface Lit {
  /** Shadows are kept for this far on every side of this spot. */
  middle: readonly [x: number, z: number]
  shadowReach: number
  pools: readonly Pool[]
}

/** How it is lit at each mood, and how thick its haze is beside the usual. */
export interface Shining { of: (mood: Mood) => Light; haze?: number }

const DOME = 20_000
/** Where no shadows are drawn, sun and sky reach into every corner. They are let down until the whole is as bright as it should be. */
const WITHOUT_SHADOWS = { sun: 0.7, sky: 0.88 }
/** The sun stands this far off, for the sake of its shadows. */
const AWAY = 420

/**
 * Lights a scene in which one unit is `metres` metres, and hangs its sky. `sky` is the same sky by itself, for a camera at its middle, to
 * go behind the planet.
 */
export function lightPlace(gl: WebGLRenderer, scene: Scene, metres: number, place: Lit, shadows: PlaceDetail['shadows'], { of, haze = 1 }: Shining) {
  const unit = 1 / metres
  const share = shadows ? { sun: 1, sky: 1 } : WITHOUT_SHADOWS
  const dome = createDome(DOME * unit)
  const sky = new Scene()
  sky.add(dome.hang())
  const middle = new Vector3(place.middle[0], 0, place.middle[1])
  const sun = new DirectionalLight()
  sun.target.position.copy(middle).multiplyScalar(unit)
  if (shadows) {
    const reach = place.shadowReach * unit
    const { shadow } = sun
    sun.castShadow = true
    shadow.mapSize.set(shadows, shadows)
    Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 20 * unit, far: 900 * unit })
    shadow.bias = -0.0006
    shadow.normalBias = 0.25 * unit
    shadow.autoUpdate = false // nothing that casts one ever moves
  }
  const above = new HemisphereLight()
  const pools = place.pools.map(({ at, power, reach }) => {
    const lamp = new PointLight('#ffb069', 0, reach * unit, 1.6)
    lamp.position.set(...at).multiplyScalar(unit)
    return { lamp, full: power * unit * unit * 6 }
  })
  const fog = new Fog(0)
  scene.fog = fog
  const overhead = dome.hang()
  scene.add(overhead, sun, sun.target, above, ...pools.map(({ lamp }) => lamp))
  const reflector = createReflector(gl)
  const kept = new Map<Mood, WebGLRenderTarget>()

  return {
    sky, sun, dome: [overhead],
    /** To be waited for before the first light. */
    prepare: (mood: Mood) => reflector.prepare(of(mood)),
    /** Never in the middle of a journey: it makes the reflections, and the shadows have to be drawn again. */
    light(mood: Mood): Light {
      const light = of(mood)
      dome.light(light)
      const reflections = kept.get(mood) ?? reflector.of(light)
      kept.set(mood, reflections)
      scene.environment = reflections.texture
      scene.environmentIntensity = light.sky * share.sky
      sun.color.set(light.sun)
      sun.intensity = light.power * share.sun
      sun.position.set(...light.from).normalize().multiplyScalar(AWAY).add(middle).multiplyScalar(unit)
      above.color.set(light.mid).lerp(new Color('#d9d4c8'), light.pale)
      above.groundColor.set(light.ground)
      above.intensity = light.sky * share.sky * 1.1
      // there by day too, unlit, so that no material has to be made again when the light changes
      for (const { lamp, full } of pools) lamp.intensity = light.lit * full
      fog.color.set(light.fog)
      return light
    },
    haze(height: number) {
      const [from, whole] = hazeAt(height)
      fog.near = from / haze * unit
      fog.far = whole / haze ** 0.6 * unit
    },
    dispose() {
      dome.dispose()
      reflector.dispose()
      sun.dispose()
      for (const { lamp } of pools) lamp.dispose()
      for (const target of kept.values()) target.dispose()
    },
  }
}
