import {
  BackSide, CubeCamera, HalfFloatType, LinearMipmapLinearFilter, Mesh, type PerspectiveCamera, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, WebGLCubeRenderTarget,
  type WebGLRenderer,
} from 'three'
import { compileFor, nextTask } from '../scene/compile'
import type { Preset } from '../settings/quality'
import { SOFTEN_SAMPLES, softenFragment, softenVertex } from './shaders/soften'
import { createCaptureMaterial } from './skyMaterial'

/** Pixels along each side of the captured sky: more give polished things a sharper reflection. */
export const SKY_SIZE: Record<Preset['lighting'], number> = { simple: 64, soft: 64, full: 64, cinematic: 256 }

/**
 * The filtered light map every material reads. three's own generator makes it once; after that it is
 * redrawn in place, one roughness level per step, because a full rebuild would drop frames on a laptop. Levels of light that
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

  const draw = (target: WebGLCubeRenderTarget, level: number, material: ShaderMaterial) => {
    const size = target.width >> level
    dome.material = material
    camera.renderTarget = target
    camera.activeMipmapLevel = level
    target.viewport.set(0, 0, size, size)
    camera.update(gl, scene)
    target.viewport.set(0, 0, target.width, target.height)
  }

  const prepare = (material: ShaderMaterial) => {
    dome.material = material
    return compileFor(sky, gl, scene, oneSide)
  }

  for (const material of [soften, capture]) await prepare(material)
  draw(sky, 0, capture)
  await nextTask()
  const generator = new PMREMGenerator(gl)
  const filtered = generator.fromCubemap(sky.texture)
  generator.dispose()
  const roughest = (filtered.texture.mipmaps?.length ?? 1) - 1
  let level = -1

  return {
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
}
