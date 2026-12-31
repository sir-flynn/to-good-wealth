import { Color, DirectionalLight, Fog, HemisphereLight, PointLight, Scene, Vector3, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import type { PlaceDetail } from '../detail'
import { createDome } from './dome'
import { hazeAt } from './haze'
import { type Light, type Mood, MOODS } from './moods'
import { reflectionsOf } from './reflections'

/** A lamp strong enough to light the walls round it: where it hangs, its power, and its reach in metres. */
export interface Pool { at: readonly [x: number, y: number, z: number]; power: number; reach: number }

/** What a place's light needs to know of it. Metres on the map. */
export interface Lit {
  /** Shadows are kept for this far on every side of this spot. */
  middle: readonly [x: number, z: number]
  shadowReach: number
  pools: readonly Pool[]
}

const DOME = 20_000
/** The sun stands this far off, for the sake of its shadows. */
const AWAY = 420

/**
 * Lights a scene in which one unit is `metres` metres, and hangs its sky. `sky` is the same sky by itself, for a camera at its middle, to
 * go behind the planet.
 */
export function lightPlace(gl: WebGLRenderer, scene: Scene, metres: number, place: Lit, shadows: PlaceDetail['shadows']) {
  const unit = 1 / metres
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
  scene.add(dome.hang(), sun, sun.target, above, ...pools.map(({ lamp }) => lamp))
  const kept = new Map<Mood, WebGLRenderTarget>()

  return {
    sky, sun,
    /** Never in the middle of a journey: it makes the reflections, and the shadows have to be drawn again. */
    light(mood: Mood): Light {
      const light = MOODS[mood]
      dome.light(light)
      const reflections = kept.get(mood) ?? reflectionsOf(gl, light)
      kept.set(mood, reflections)
      scene.environment = reflections.texture
      scene.environmentIntensity = light.sky
      sun.color.set(light.sun)
      sun.intensity = light.power
      sun.position.set(...light.from).normalize().multiplyScalar(AWAY).add(middle).multiplyScalar(unit)
      sun.shadow.needsUpdate = true
      above.color.set(light.mid).lerp(new Color('#d9d4c8'), light.pale)
      above.groundColor.set(light.ground)
      above.intensity = light.sky * 1.1
      // there by day too, unlit, so that no material has to be made again when the light changes
      for (const { lamp, full } of pools) lamp.intensity = light.lit * full
      fog.color.set(light.fog)
      return light
    },
    haze(height: number) {
      const [from, whole] = hazeAt(height)
      fog.near = from * unit
      fog.far = whole * unit
    },
    dispose() {
      dome.dispose()
      sun.dispose()
      for (const { lamp } of pools) lamp.dispose()
      for (const target of kept.values()) target.dispose()
    },
  }
}
