// Dusk sky, open sea and light, from the game's own shaders. Nothing here knows about the board.
import { CircleGeometry, DataTexture, DataUtils, DirectionalLight, Fog, Group, HalfFloatType, Mesh, RGBAFormat, SphereGeometry, Vector2 } from 'three'
import { look, SKY_BOOST, uniforms, updateAtmosphere } from '@game/environment/atmosphere'
import { dayAt, DUSK_T } from '@game/environment/clock'
import { createSkyLightMap } from '@game/environment/skyLightMap'
import { createSkyMaterial } from '@game/environment/skyMaterial'
import { createMirrorWater, createSkyWater } from '@game/environment/waterMaterial'
import { waterTime } from '@game/models/materials/solid'

const moment = { ...dayAt(DUSK_T), weather: 'clear', intensity: 1, wind: 0.16 }
const calm = { strength: 0, azimuth: 0 }

/** The game's far shore of hills becomes an open horizon: this board stands on an ocean. */
function openHorizon() {
  const low = new Uint16Array(4).fill(DataUtils.toHalfFloat(-1))
  const flat = new DataTexture(low, 1, 1, RGBAFormat, HalfFloatType)
  flat.needsUpdate = true
  uniforms.ridges.value.dispose()
  uniforms.ridges.value = flat
}

/**
 * `mirror`: true reflects the scene, false only the sky (much cheaper). `shadow`: pixels along each side of the shadow map.
 * The shadow is drawn once and again whenever `shadowDirty()` is called.
 */
export function addSky(scene, { mirror = true, shadow = 4096, reach = 21 } = {}) {
  openHorizon()
  updateAtmosphere(moment, calm, 0)
  const group = new Group()
  group.name = 'sky and sea'

  const dome = new Mesh(new SphereGeometry(1, 48, 32), createSkyMaterial('full'))
  dome.material.fragmentShader = dome.material.fragmentShader.replace('skyColour(normalize(direction), detail)', 'skyColour(normalize(vec3(direction.x, abs(direction.y) + .0004 * length(direction), direction.z)), detail)') // the sliver between the sea's edge and the true horizon is sky too
  dome.frustumCulled = false
  dome.renderOrder = 1

  const disc = new CircleGeometry(1400, 96)
  const still = mirror ? createMirrorWater(disc, { samples: 4, taps: 3, fine: false }) : null
  const sea = still ? still.mirror : new Mesh(disc, createSkyWater(true))
  sea.rotation.x = -Math.PI / 2
  // far out the sea takes the very colour of the sky behind it, so that no line shows where it ends
  sea.material.fragmentShader = sea.material.fragmentShader.replace('gl_FragColor = vec4(c, 1.);', 'if (dist > 160.) c = mix(c, skyColour(vec3(-view.x, abs(view.y) + .0004, -view.z), 0.) * boost, smoothstep(160., 1200., dist));\n  gl_FragColor = vec4(c, 1.);')
  if (still) {
    const size = new Vector2()
    const reflect = sea.onBeforeRender
    sea.onBeforeRender = (renderer, ...rest) => {
      renderer.getDrawingBufferSize(size).multiplyScalar(0.8).round()
      const target = still.mirror.getRenderTarget()
      if (target.width !== size.x || target.height !== size.y) { target.setSize(size.x, size.y); still.refresh() } // a new size begins empty, so it is filled at once
      reflect(renderer, ...rest)
    }
  }

  const key = new DirectionalLight(look.key, look.keyPower)
  key.position.copy(look.keyFrom).multiplyScalar(40)
  key.position.z -= 1
  key.target.position.set(0, 0, -1)
  key.castShadow = shadow > 0
  key.shadow.mapSize.set(shadow || 1, shadow || 1)
  key.shadow.radius = 2
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.03
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 80 })
  key.shadow.autoUpdate = false
  key.shadow.needsUpdate = true
  const fill = new DirectionalLight(look.fill, look.fillPower)
  fill.position.set(6, 9, 12)

  group.add(dome, sea, key, key.target, fill)
  scene.add(group)
  scene.fog = new Fog(look.horizon.clone().multiplyScalar(SKY_BOOST), 45, 190)
  scene.environmentIntensity = look.ambient

  // The light map needs the renderer, which first shows itself when the sky is drawn.
  let map
  let settle
  const lit = new Promise(resolve => { settle = resolve })
  dome.onBeforeRender = (renderer) => {
    dome.onBeforeRender = () => {}
    setTimeout(async () => {
      map = await createSkyLightMap(renderer, 'full')
      while (!map.step());
      scene.environment = map.texture
      settle()
    })
  }

  let last = null
  return {
    group,
    lit,
    shadowDirty() { key.shadow.needsUpdate = true },
    /** `time` in seconds from any starting point. */
    update(time, reflect = true) {
      const seconds = last === null ? 0 : Math.min(0.1, Math.max(0, time - last))
      last = time
      updateAtmosphere(moment, calm, seconds)
      waterTime.value = time
      if (reflect) still?.refresh()
    },
    dispose() {
      scene.remove(group)
      scene.environment = scene.fog = null
      map?.dispose()
      key.dispose()
      dome.geometry.dispose()
      dome.material.dispose()
      if (still) still.dispose()
      else { disc.dispose(); sea.material.dispose() }
    },
  }
}
