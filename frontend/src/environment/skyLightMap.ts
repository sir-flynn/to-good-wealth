import {
  BackSide, CubeCamera, HalfFloatType, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, type PerspectiveCamera, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, WebGLCubeRenderTarget,
  PCFShadowMap, type WebGLRenderer,
} from 'three'
import { nextTask } from '../scene/compile'
import { patience, whilePatient } from '../scene/patience'
import type { Preset } from '../settings/quality'
import { SOFTEN_SAMPLES, softenFragment, softenVertex } from './shaders/soften'
import { createCaptureMaterial } from './skyMaterial'

/** Pixels along each side of the captured sky: more give polished things a sharper reflection. */
export const SKY_SIZE: Record<Preset['lighting'], number> = { simple: 64, soft: 64, full: 64, cinematic: 256 }

/** As large as three's own generator makes one, and with as many levels of roughness, so that every material reads it in the same way. */
const FILTERED_SIZE = 256
const SMALLEST = 8

/** An empty light map of the kind that PMREMGenerator makes. Its own shaders would hold up the page while it filled one. */
function lightMap() {
  const target = new WebGLCubeRenderTarget(FILTERED_SIZE, { minFilter: LinearMipmapLinearFilter, generateMipmaps: false, type: HalfFloatType, colorSpace: LinearSRGBColorSpace, depthBuffer: false })
  const mipmaps = target.texture.mipmaps as unknown as { width: number; height: number }[]
  for (let size = FILTERED_SIZE; size >= SMALLEST; size /= 2) mipmaps.push({ width: size, height: size })
  return Object.assign(target, { texture: Object.assign(target.texture, { name: 'PMREM', isPMREMTexture: true }) })
}

/**
 * The filtered light map every material reads, drawn in place, one roughness level per step, because all of it at once would
 * drop frames on a laptop. Levels of light that
 * share a size share the map, and only `see` the sky differently.
 */
export async function createSkyLightMap(gl: WebGLRenderer, lighting: Preset['lighting']) {
  const size = SKY_SIZE[lighting]
  let seen: Preset['lighting'] | null = lighting
  const sky = new WebGLCubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter })
  let capture = createCaptureMaterial(lighting)
  const soften = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    defines: { SAMPLES: SOFTEN_SAMPLES },
    uniforms: { sky: { value: sky.texture }, skySize: { value: size }, roughness: { value: 0 } },
    vertexShader: softenVertex,
    fragmentShader: softenFragment,
  })
  const dome = new Mesh<SphereGeometry, ShaderMaterial>(new SphereGeometry(10, 32, 16), capture)
  dome.frustumCulled = false
  const scene = new Scene().add(dome)
  const camera = new CubeCamera(0.1, 100, sky)
  const oneSide = camera.children[0] as PerspectiveCamera

  /** The sky throws no shadows, and yet its shaders would be made anew for a level with shadows of another kind. */
  const unshaded = <T>(work: () => T): T => {
    const { enabled, type } = gl.shadowMap
    Object.assign(gl.shadowMap, { enabled: false, type: PCFShadowMap })
    try {
      return work()
    } finally {
      Object.assign(gl.shadowMap, { enabled, type })
    }
  }
  const draw = (target: WebGLCubeRenderTarget, level: number, material: ShaderMaterial) => {
    const size = target.width >> level
    dome.material = material
    camera.renderTarget = target
    camera.activeMipmapLevel = level
    target.viewport.set(0, 0, size, size)
    unshaded(() => camera.update(gl, scene))
    target.viewport.set(0, 0, target.width, target.height)
  }

  const prepare = (material: ShaderMaterial) => {
    dome.material = material
    const before = gl.getRenderTarget()
    gl.setRenderTarget(sky)
    const compiled = unshaded(() => gl.compileAsync(scene, oneSide))
    gl.setRenderTarget(before)
    return whilePatient(compiled, patience(gl))
  }

  for (const material of [soften, capture]) await prepare(material)
  const filtered = lightMap()
  const roughest = filtered.texture.mipmaps.length - 1
  let level = -1

  const made = {
    texture: filtered.texture,
    /** Draws the next level and says whether the map is now complete. */
    step() {
      if (level < 0) draw(sky, 0, capture)
      else if (level === 0) draw(filtered, 0, capture)
      else {
        soften.uniforms.roughness.value = PMREMGenerator.lodToRoughness(level, roughest)
        draw(filtered, level, soften)
      }
      level = level === roughest ? -1 : level + 1
      return level < 0
    },
    /** Draws the sky as another level of light has it, from the start of the next redraw. Says whether that changes anything. */
    async see(wanted: Preset['lighting']) {
      if (wanted === seen) return false
      seen = wanted
      const next = createCaptureMaterial(wanted)
      await prepare(next)
      if (seen !== wanted) {
        next.dispose()
        return false
      }
      capture.dispose()
      capture = next
      level = -1
      return true
    },
    dispose() {
      seen = null
      filtered.dispose()
      sky.dispose()
      capture.dispose()
      soften.dispose()
      dome.geometry.dispose()
    },
  }
  do await nextTask()
  while (!made.step())
  return made
}
