// The game's own dusk over an open sea, for looking at towns by.
import { CircleGeometry, DataTexture, DataUtils, DirectionalLight, Fog, HalfFloatType, Mesh, RGBAFormat, type Scene, type ShaderMaterial, SphereGeometry, type WebGLRenderer } from 'three'
import { look, SKY_BOOST, uniforms, updateAtmosphere } from '../../../src/environment/atmosphere'
import { dayAt, DUSK_T, type EnvironmentMoment } from '../../../src/environment/clock'
import { createSkyLightMap } from '../../../src/environment/skyLightMap'
import { createSkyMaterial } from '../../../src/environment/skyMaterial'
import { createMirrorWater } from '../../../src/environment/waterMaterial'
import { waterTime } from '../../../src/models/materials/solid'

const MOMENT = { ...dayAt(DUSK_T), weather: 'clear', intensity: 1, wind: 0.16 } as EnvironmentMoment
const CALM = { strength: 0, azimuth: 0 }

/** The hills on the game's far shore give way to an open horizon. */
function openHorizon() {
  const flat = new DataTexture(new Uint16Array(4).fill(DataUtils.toHalfFloat(-1)), 1, 1, RGBAFormat, HalfFloatType)
  flat.needsUpdate = true
  uniforms.ridges.value.dispose()
  uniforms.ridges.value = flat
}

export async function evening(gl: WebGLRenderer, scene: Scene) {
  openHorizon()
  updateAtmosphere(MOMENT, CALM, 0)
  const dome = new Mesh(new SphereGeometry(1, 48, 32), createSkyMaterial('full') as ShaderMaterial)
  dome.material.fragmentShader = dome.material.fragmentShader.replace('skyColour(normalize(direction), detail)', 'skyColour(normalize(vec3(direction.x, abs(direction.y) + .0004 * length(direction), direction.z)), detail)')
  dome.frustumCulled = false
  dome.renderOrder = 1
  const still = createMirrorWater(new CircleGeometry(1400, 96), { samples: 4, taps: 3, fine: false })
  const sea = still.mirror
  sea.rotation.x = -Math.PI / 2
  const water = sea.material as ShaderMaterial
  water.fragmentShader = water.fragmentShader.replace('gl_FragColor = vec4(c, 1.);', 'if (dist > 160.) c = mix(c, skyColour(vec3(-view.x, abs(view.y) + .0004, -view.z), 0.) * boost, smoothstep(160., 1200., dist));\n  gl_FragColor = vec4(c, 1.);')
  const key = new DirectionalLight(look.key, look.keyPower)
  key.position.copy(look.keyFrom).multiplyScalar(40)
  const fill = new DirectionalLight(look.fill, look.fillPower)
  fill.position.set(6, 9, 12)
  scene.add(dome, sea, key, key.target, fill)
  scene.fog = new Fog(look.horizon.clone().multiplyScalar(SKY_BOOST), 45, 190)
  scene.environmentIntensity = look.ambient
  const map = await createSkyLightMap(gl, 'full')
  while (!map.step());
  scene.environment = map.texture
  return {
    from: look.keyFrom,
    update(seconds: number, width: number, height: number) {
      updateAtmosphere(MOMENT, CALM, 0.05)
      waterTime.value = seconds
      still.mirror.getRenderTarget().setSize(width, height)
      still.refresh()
    },
  }
}
